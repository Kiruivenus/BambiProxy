import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { requireAuth, type User } from "@/lib/auth"
import type { Order, Pricing, ProxyPurchase, WalletLedger } from "@/lib/types"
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
        { error: "A refund has already been issued for this proxy." },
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

    // A proxy is considered dead for refund if:
    // 1. Admin marked status as "dead", "expired", or "disabled" in proxies collection
    // 2. Admin toggled isActive to false in proxies collection
    // 3. The proxy was deleted/removed by admin (not found in inventory)
    // 4. The purchase record itself or purchase.proxy was marked dead
    const isDead = Boolean(
      !linkedProxy ||
        linkedProxy.status === "dead" ||
        linkedProxy.isActive === false ||
        linkedProxy.status === "expired" ||
        linkedProxy.status === "disabled" ||
        (purchase as any).status === "dead" ||
        (purchase.proxy as any)?.status === "dead"
    )

    // If proxy is still active (not marked as dead or disabled by admin), decline refund
    if (!isDead) {
      return NextResponse.json(
        {
          error:
            "This proxy is currently Active in the database. Refunds can only be processed if an admin has verified and marked the proxy as Dead or Inactive. If your proxy is not working, please click 'Claim Bad Proxy' to submit a refund claim for admin review.",
        },
        { status: 400 }
      )
    }

    // Determine exact per-proxy refund amount from the original order
    let refundAmount = 0
    if (purchase.orderId) {
      const order = await db.collection<Order>("orders").findOne({ _id: purchase.orderId })
      if (order && order.price > 0) {
        const qty = Math.max(1, order.quantity || 1)
        refundAmount = Math.round(order.price / qty)
      }
    }

    if (refundAmount <= 0) {
      const pricing = await db.collection<Pricing>("pricing").findOne({
        country: purchase.proxy.country,
      })
      refundAmount = pricing?.daily || pricing?.priceKES || 0
    }

    if (refundAmount <= 0) {
      return NextResponse.json(
        { error: "Unable to determine order price for refund. Please submit a support ticket." },
        { status: 400 }
      )
    }

    const now = new Date()

    // Atomic guard so concurrent requests can never double-refund
    const markRes = await db.collection<ProxyPurchase>("purchases").updateOne(
      { _id: purchase._id, userId: user._id, refunded: { $ne: true } },
      {
        $set: {
          refunded: true,
          refundedAt: now,
          refundAmount,
          expiresAt: now,
          status: "dead",
        },
      }
    )

    if (markRes.modifiedCount === 0) {
      return NextResponse.json(
        { error: "A refund has already been issued for this proxy." },
        { status: 400 }
      )
    }

    // When a proxy is refunded, ensure the underlying proxy is NOT reactivated.
    // It must stay strictly inactive and dead/sold so no other user can buy it.
    if (purchase.proxyId) {
      try {
        const linkedP = await db.collection("proxies").findOne({ _id: purchase.proxyId })
        if (linkedP) {
          await db.collection("proxies").updateOne(
            { _id: purchase.proxyId },
            {
              $set: {
                isActive: false,
                status: linkedP.status === "dead" ? "dead" : "sold",
              },
            }
          )
        }
      } catch (err) {
        console.warn("Failed to deactivate refunded proxy:", err)
      }
    }

    const freshUser = await db.collection<User>("users").findOne({ _id: user._id })
    const balanceBefore = freshUser?.balance || 0
    const balanceAfter = balanceBefore + refundAmount

    await db.collection<User>("users").updateOne(
      { _id: user._id },
      { $inc: { balance: refundAmount } }
    )

    const ledgerEntry: WalletLedger = {
      _id: new ObjectId(),
      userId: user._id,
      amount: refundAmount,
      type: "refund",
      reference: `REFUND-PRX-${purchase.uniqueCode || purchase._id.toString().slice(-6).toUpperCase()}`,
      balanceBefore,
      balanceAfter,
      createdAt: now,
    }
    await db.collection<WalletLedger>("wallet_ledgers").insertOne(ledgerEntry)

    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId: user._id,
      title: "Proxy Refund Processed",
      message: `Proxy #${purchase.uniqueCode || ""} (${purchase.proxy.ip}:${purchase.proxy.port}) was confirmed Dead by admin. KES ${refundAmount.toLocaleString()} has been credited to your Bambi Proxy balance.`,
      type: "success",
      read: false,
      createdAt: now,
    })

    sendTelegramAlert(
      `💸 <b>Bambi Proxy — PROXY REFUND PROCESSED</b>\n\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Proxy:</b> ${purchase.proxy.ip}:${purchase.proxy.port} (#${purchase.uniqueCode || "N/A"})\n` +
        `<b>Status:</b> Confirmed Dead by Admin\n` +
        `<b>Credited to Balance:</b> KES ${refundAmount.toLocaleString()}`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      refundAmount,
      newBalance: balanceAfter,
      message: `Proxy confirmed dead by admin. KES ${refundAmount.toLocaleString()} has been credited to your account balance.`,
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[Proxy Refund] Error:", error)
    return NextResponse.json({ error: "Failed to process refund" }, { status: 500 })
  }
}
