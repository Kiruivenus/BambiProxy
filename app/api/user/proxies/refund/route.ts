import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import net from "net"
import { getDb } from "@/lib/mongodb"
import { requireAuth, type User } from "@/lib/auth"
import type { Order, Pricing, ProxyPurchase, WalletLedger } from "@/lib/types"
import { sendTelegramAlert } from "@/lib/telegram"

function verifyTcpPortOnline(host: string, port: number, timeoutMs = 4500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket()
    let settled = false

    const finish = (online: boolean) => {
      if (settled) return
      settled = true
      try {
        socket.destroy()
      } catch {}
      resolve(online)
    }

    socket.setTimeout(timeoutMs)
    socket.once("connect", () => finish(true))
    socket.once("timeout", () => finish(false))
    socket.once("error", () => finish(false))

    try {
      socket.connect(port, host)
    } catch {
      finish(false)
    }
  })
}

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

    const now = new Date()
    const purchasedAt = new Date(purchase.purchasedAt)
    const elapsedMs = now.getTime() - purchasedAt.getTime()
    const twoHoursMs = 2 * 60 * 60 * 1000

    if (elapsedMs > twoHoursMs) {
      return NextResponse.json(
        {
          error:
            "Automatic offline refunds are available within two (2) hours of purchase. If within five (5) hours of purchase, please click Claim Bad Proxy to submit a Refund ticket.",
        },
        { status: 400 }
      )
    }

    // Check proxy status in DB + live TCP reachability check
    const linkedProxy = purchase.proxyId
      ? await db.collection("proxies").findOne({ _id: purchase.proxyId })
      : null

    const markedDead = linkedProxy?.status === "dead"
    const isPortOnline = markedDead
      ? false
      : await verifyTcpPortOnline(purchase.proxy.ip, Number(purchase.proxy.port))

    if (isPortOnline) {
      return NextResponse.json(
        {
          error:
            "Automatic verification confirmed this proxy port is online. If the proxy is not working properly, click Claim Bad Proxy (within 5 hours of purchase) to submit a manual Refund ticket.",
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
        { error: "Unable to determine order price for automatic refund. Please submit a Refund ticket." },
        { status: 400 }
      )
    }

    // Atomic guard so concurrent requests can never double-refund
    const markRes = await db.collection<ProxyPurchase>("purchases").updateOne(
      { _id: purchase._id, userId: user._id, refunded: { $ne: true } },
      {
        $set: {
          refunded: true,
          refundedAt: now,
          refundAmount,
          expiresAt: now,
        },
      }
    )

    if (markRes.modifiedCount === 0) {
      return NextResponse.json(
        { error: "A refund has already been issued for this proxy." },
        { status: 400 }
      )
    }

    if (purchase.proxyId) {
      await db.collection("proxies").updateOne(
        { _id: purchase.proxyId },
        { $set: { status: "dead", isActive: false } }
      )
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
      title: "Automatic Offline Proxy Refund Credited",
      message: `Proxy #${purchase.uniqueCode || ""} (${purchase.proxy.ip}:${purchase.proxy.port}) was confirmed offline within 2 hours of purchase. KES ${refundAmount.toLocaleString()} has been credited to your Bambi Proxy balance.`,
      type: "success",
      read: false,
      createdAt: now,
    })

    sendTelegramAlert(
      `💸 <b>Bambi Proxy — AUTO OFFLINE REFUND</b>\n\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Proxy:</b> ${purchase.proxy.ip}:${purchase.proxy.port} (#${purchase.uniqueCode || "N/A"})\n` +
        `<b>Credited to Balance:</b> KES ${refundAmount.toLocaleString()}`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      refundAmount,
      newBalance: balanceAfter,
      message: `Proxy confirmed offline. KES ${refundAmount.toLocaleString()} has been credited to your account balance.`,
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[Auto Proxy Refund] Error:", error)
    return NextResponse.json({ error: "Failed to process automatic refund" }, { status: 500 })
  }
}

