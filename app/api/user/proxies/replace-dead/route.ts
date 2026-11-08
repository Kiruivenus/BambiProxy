import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import type { Proxy, ProxyCategory, ProxyPurchase } from "@/lib/types"
import { findAvailableProxies, lockAndAllocateProxy } from "@/lib/fulfillment"
import { sendTelegramAlert } from "@/lib/telegram"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { purchaseId } = body

    if (!purchaseId || !ObjectId.isValid(purchaseId)) {
      return NextResponse.json({ error: "Invalid proxy selection." }, { status: 400 })
    }

    const db = await getDb()
    const purchase = await db.collection<ProxyPurchase>("purchases").findOne({
      _id: new ObjectId(purchaseId),
      userId: user._id,
    })

    if (!purchase) {
      return NextResponse.json({ error: "Purchased proxy record not found." }, { status: 404 })
    }

    if (purchase.refunded) {
      return NextResponse.json({ error: "Cannot replace a proxy that has already been refunded." }, { status: 400 })
    }

    const now = new Date()
    if (new Date(purchase.expiresAt) <= now) {
      return NextResponse.json(
        { error: "This proxy package has expired. Please purchase a new proxy to continue." },
        { status: 400 }
      )
    }

    // Check proxy status in DB (status is strictly controlled by admin)
    let linkedProxy: any = null
    if (purchase.proxyId) {
      try {
        const pId =
          typeof purchase.proxyId === "string" && ObjectId.isValid(purchase.proxyId)
            ? new ObjectId(purchase.proxyId)
            : purchase.proxyId
        linkedProxy = await db.collection("proxies").findOne({ _id: pId })
      } catch {}
    }

    if (!linkedProxy && purchase.proxy?.ip && purchase.proxy?.port) {
      const portNum = Number(purchase.proxy.port)
      const portStr = String(purchase.proxy.port)
      linkedProxy = await db.collection("proxies").findOne(
        {
          ip: purchase.proxy.ip.trim(),
          port: { $in: [portNum, portStr] },
        },
        { sort: { _id: -1 } }
      )
    }

    // Verify proxy is confirmed dead or inactive by admin in DB
    const isDead = Boolean(
      !linkedProxy ||
        linkedProxy.status === "dead" ||
        linkedProxy.isActive === false ||
        linkedProxy.status === "expired" ||
        linkedProxy.status === "disabled" ||
        (purchase as any).status === "dead" ||
        (purchase.proxy as any)?.status === "dead"
    )

    if (!isDead) {
      return NextResponse.json(
        {
          error:
            "This proxy is currently verified as Active in the database. Replacement is only available once verified as dead by admin. If your proxy is offline or faulty, click 'Claim Bad Proxy' below for admin review.",
        },
        { status: 400 }
      )
    }

    // Match exact country and category
    const country = purchase.proxy.country
    const category: ProxyCategory = (purchase.proxy.category as ProxyCategory) || "residential"

    // Deduplication: exclude current proxy and any previously assigned proxy IDs in replacementHistory
    const excludedIds = new Set<string>()
    if (purchase.proxyId) {
      excludedIds.add(purchase.proxyId.toString())
    }
    if (Array.isArray(purchase.replacementHistory)) {
      for (const h of purchase.replacementHistory) {
        if (h.previousProxyId) excludedIds.add(h.previousProxyId.toString())
      }
    }

    // Fetch available candidates (dead proxy replacement does not enforce cooldown or minValidity)
    let candidates = (
      await findAvailableProxies(db, country, user._id, category, 5, true, 0)
    ).filter((c) => !excludedIds.has(c._id.toString()))

    if (candidates.length === 0) {
      const categoryLabel =
        category === "fb_marketplace"
          ? "Facebook Marketplace"
          : category === "static_isp"
          ? "Static ISP"
          : "Residential"
      return NextResponse.json(
        {
          error: `No alternative ${categoryLabel} proxies currently available in ${country}. Our stock is being replenished—please try again shortly or contact support.`,
        },
        { status: 400 }
      )
    }

    // Atomic allocation loop
    let allocatedCandidate: Proxy | null = null
    for (const cand of candidates) {
      const locked = await lockAndAllocateProxy(db, cand, category)
      if (locked) {
        allocatedCandidate = locked
        break
      }
    }

    if (!allocatedCandidate) {
      return NextResponse.json(
        { error: "Selected replacement was just allocated to another customer. Please try again in a few seconds." },
        { status: 409 }
      )
    }

    // Retire old dead proxy: strictly ensure it stays inactive and dead so no one else can buy it
    if (purchase.proxyId) {
      try {
        await db.collection("proxies").updateOne(
          { _id: purchase.proxyId },
          {
            $set: {
              isActive: false,
              status: "dead",
            },
          }
        )
      } catch (err) {
        console.warn("Failed to deactivate retired dead proxy:", err)
      }
    }

    // Record replacement in purchase history
    const historyEntry = {
      previousProxyId: purchase.proxyId,
      previousIp: purchase.proxy.ip,
      previousPort: purchase.proxy.port,
      replacedAt: now,
      reason: "dead_replacement",
    }

    // Update purchase document:
    // IMPORTANT: purchasedAt is NOT modified so original purchase timer ("Purchased X hrs ago") stays constant
    const updateRes = await db.collection<ProxyPurchase>("purchases").updateOne(
      { _id: purchase._id, userId: user._id },
      {
        $set: {
          proxyId: allocatedCandidate._id,
          proxy: {
            ip: allocatedCandidate.ip,
            port: allocatedCandidate.port,
            username: allocatedCandidate.username || purchase.proxy.username,
            password: allocatedCandidate.password || purchase.proxy.password,
            country: allocatedCandidate.country || purchase.proxy.country,
            countryCode: allocatedCandidate.countryCode || purchase.proxy.countryCode,
            category: allocatedCandidate.category || purchase.proxy.category,
            city: allocatedCandidate.city || purchase.proxy.city,
            state: allocatedCandidate.state || purchase.proxy.state,
            protocol: allocatedCandidate.protocol || purchase.proxy.protocol,
          },
          status: "available",
          lastReplacedAt: now,
        },
        $inc: { replacementCount: 1 },
        $push: { replacementHistory: historyEntry as any },
      }
    )

    if (updateRes.modifiedCount === 0) {
      return NextResponse.json({ error: "Failed to update proxy record." }, { status: 500 })
    }

    // Send Telegram Notification
    sendTelegramAlert(
      `💀➡️✨ <b>Dead Proxy Replaced Successfully</b>\n\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Country:</b> ${allocatedCandidate.country}\n` +
        `<b>Category:</b> ${category}\n` +
        `<b>Old Dead Endpoint:</b> ${purchase.proxy.ip}:${purchase.proxy.port} (#${purchase.uniqueCode || "N/A"})\n` +
        `<b>New Endpoint:</b> ${allocatedCandidate.ip}:${allocatedCandidate.port}\n` +
        `<b>Status:</b> Active & Working`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      message: `Dead proxy replaced successfully! New working ${allocatedCandidate.country} endpoint provisioned.`,
      newProxy: {
        id: purchase._id.toString(),
        ip: allocatedCandidate.ip,
        port: allocatedCandidate.port,
        username: allocatedCandidate.username || purchase.proxy.username,
        password: allocatedCandidate.password || purchase.proxy.password,
        country: allocatedCandidate.country || purchase.proxy.country,
        countryCode: allocatedCandidate.countryCode || purchase.proxy.countryCode,
        category: allocatedCandidate.category || purchase.proxy.category,
        protocol: allocatedCandidate.protocol || purchase.proxy.protocol,
        status: "available",
      },
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[Replace Dead Proxy] Error:", error)
    return NextResponse.json({ error: "Failed to replace dead proxy" }, { status: 500 })
  }
}

