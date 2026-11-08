import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import type { Proxy, ProxyCategory, ProxyPurchase } from "@/lib/types"
import { getPlatformSettings } from "@/app/admin/platform-actions"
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
      return NextResponse.json({ error: "Purchased proxy not found." }, { status: 404 })
    }

    if (purchase.refunded) {
      return NextResponse.json(
        { error: "Cannot replace a proxy that has already been refunded." },
        { status: 400 }
      )
    }

    const now = new Date()
    if (new Date(purchase.expiresAt) <= now) {
      return NextResponse.json(
        { error: "This proxy package has expired. Please purchase a new proxy to continue." },
        { status: 400 }
      )
    }

    // Static ISP proxies cannot be replaced via automated 1-click replacement
    if (purchase.proxy?.category === "static_isp") {
      return NextResponse.json(
        { error: "Static ISP proxies are dedicated lines and cannot be automated-replaced. Please contact support if you need assistance." },
        { status: 400 }
      )
    }

    // Replacement limits & cooldown settings configured by admin
    const platformSettings = await getPlatformSettings()
    const maxAllowed = platformSettings.maxReplacementsPerProxy ?? 3
    const cooldownHours =
      typeof platformSettings.replacementCooldownHours === "number" &&
      platformSettings.replacementCooldownHours >= 0
        ? platformSettings.replacementCooldownHours
        : 3

    const currentCount = purchase.replacementCount || 0
    if (currentCount >= maxAllowed) {
      return NextResponse.json(
        {
          error: `Maximum replacement limit of ${maxAllowed} reached for this proxy (#${purchase.uniqueCode || purchase._id.toString().slice(-4)}). You can purchase a new proxy to get fresh replacements.`,
        },
        { status: 400 }
      )
    }

    // Check if proxy is dead in DB (dead proxies bypass routine rotation cooldown)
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

    const isDeadProxy = Boolean(
      !linkedProxy ||
        linkedProxy.status === "dead" ||
        linkedProxy.isActive === false ||
        linkedProxy.status === "disabled" ||
        (purchase as any).status === "dead" ||
        (purchase.proxy as any)?.status === "dead"
    )

    // Cooldown check applies strictly to routine rotations; dead proxies are replaced immediately
    const referenceTime = purchase.lastReplacedAt
      ? new Date(purchase.lastReplacedAt).getTime()
      : new Date(purchase.purchasedAt).getTime()
    const elapsedMs = now.getTime() - referenceTime
    const cooldownMs = cooldownHours * 60 * 60 * 1000

    if (!isDeadProxy && cooldownMs > 0 && elapsedMs < cooldownMs) {
      const remainingMs = cooldownMs - elapsedMs
      const totalMinutes = Math.ceil(remainingMs / 60000)
      const h = Math.floor(totalMinutes / 60)
      const m = totalMinutes % 60
      const durationStr = h > 0 ? `${h}h ${m}m` : `${m}m`
      return NextResponse.json(
        { error: `Replacement cooldown active (${cooldownHours}h policy). Please wait ${durationStr} before requesting a replacement on this proxy.` },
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

    // Check remaining validity to ensure candidate proxy will remain active
    const remainingDays = Math.max(
      0,
      Math.ceil((new Date(purchase.expiresAt).getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
    )
    const minValidity = remainingDays > 7 ? 7 : remainingDays > 1 ? 1 : 0

    // Fetch available candidates
    let candidates = (
      await findAvailableProxies(db, country, user._id, category, 5, true, minValidity)
    ).filter((c) => !excludedIds.has(c._id.toString()))

    // Fallback if strict minValidity returns empty: try without duration constraint
    if (candidates.length === 0 && minValidity > 0) {
      candidates = (
        await findAvailableProxies(db, country, user._id, category, 5, true, 0)
      ).filter((c) => !excludedIds.has(c._id.toString()))
    }

    if (candidates.length === 0) {
      const categoryLabel =
        category === "fb_marketplace"
          ? "Facebook Marketplace"
          : category === "static_isp"
          ? "Static ISP"
          : "Residential"
      return NextResponse.json(
        {
          error: `No alternative ${categoryLabel} proxies currently available in ${country}. Our inventory is being refreshed—please try again shortly or contact support.`,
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
        { error: "Selected replacement was just allocated to another request. Please try again in a few seconds." },
        { status: 409 }
      )
    }

    // Handle retired proxy: Once a proxy becomes full or is marked sold/inactive/dead,
    // it must NEVER be reactivated or made available for other users to buy upon replacement or refund.
    if (purchase.proxyId) {
      try {
        const oldProxy = await db.collection<Proxy>("proxies").findOne({ _id: purchase.proxyId })
        if (oldProxy) {
          const effectiveMax = oldProxy.maxUsage || (category === "fb_marketplace" ? 5 : 1)
          const wasFullOrSold =
            oldProxy.status === "sold" ||
            oldProxy.status === "dead" ||
            !oldProxy.isActive ||
            (oldProxy.currentUsage || 0) >= effectiveMax

          if (wasFullOrSold) {
            // Once a proxy becomes full or is marked sold/inactive, it stays sold and inactive forever.
            // Under NO circumstance reactivate it or reopen it for other customers.
            await db.collection("proxies").updateOne(
              { _id: purchase.proxyId },
              {
                $set: {
                  isActive: false,
                  status: oldProxy.status === "dead" ? "dead" : "sold",
                },
              }
            )
          } else if (oldProxy.currentUsage && oldProxy.currentUsage > 0) {
            // If the proxy was still below full capacity and still actively taking users,
            // decrement usage without mutating active/sold flags.
            const newUsage = Math.max(0, oldProxy.currentUsage - 1)
            await db.collection("proxies").updateOne(
              { _id: purchase.proxyId },
              {
                $set: {
                  currentUsage: newUsage,
                },
              }
            )
          }
        }
      } catch (err) {
        console.warn("Failed to handle retired proxy on replacement:", err)
      }
    }

    // Record replacement in purchase document
    const historyEntry = {
      previousProxyId: purchase.proxyId,
      previousIp: purchase.proxy.ip,
      previousPort: purchase.proxy.port,
      replacedAt: now,
    }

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
          lastReplacedAt: now,
        },
        $inc: { replacementCount: 1 },
        $push: { replacementHistory: historyEntry as any },
      }
    )

    if (updateRes.modifiedCount === 0) {
      return NextResponse.json({ error: "Failed to update proxy record." }, { status: 500 })
    }

    // Send Admin Telegram Alert
    sendTelegramAlert(
      `🔄 *Automated 1-Click Proxy Replacement*\n` +
      `User: \`${user.email}\`\n` +
      `Country: *${allocatedCandidate.country}*\n` +
      `Category: *${category}*\n` +
      `Old Endpoint: \`${purchase.proxy.ip}:${purchase.proxy.port}\`\n` +
      `New Endpoint: \`${allocatedCandidate.ip}:${allocatedCandidate.port}\`\n` +
      `Replacements Used: *${currentCount + 1}/${maxAllowed}*`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      message: `Proxy replaced successfully! New ${allocatedCandidate.country} endpoint provisioned.`,
      replacementCount: currentCount + 1,
      maxReplacements: maxAllowed,
      newProxy: {
        ip: allocatedCandidate.ip,
        port: allocatedCandidate.port,
        country: allocatedCandidate.country,
      },
    })
  } catch (error: any) {
    console.error("Proxy replacement error:", error)
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Please log in to replace your proxy." }, { status: 401 })
    }
    return NextResponse.json({ error: "Internal server error during replacement." }, { status: 500 })
  }
}

