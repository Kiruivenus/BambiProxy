import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin, type User } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { Order, Pricing, ProxyPurchase, SupportTicket, SupportTicketMessage, WalletLedger } from "@/lib/types"

export async function GET() {
  try {
    await requireAdmin()
    const db = await getDb()

    const tickets = await db
      .collection<SupportTicket>("support_tickets")
      .find({})
      .sort({ updatedAt: -1 })
      .limit(200)
      .toArray()

    const purchaseIds = tickets.map((t) => t.purchaseId).filter((id): id is ObjectId => Boolean(id))
    const purchases = purchaseIds.length
      ? await db
          .collection<ProxyPurchase>("purchases")
          .find({ _id: { $in: purchaseIds } })
          .toArray()
      : []
    const purchaseMap = new Map(purchases.map((p) => [p._id.toString(), p]))

    return NextResponse.json({
      success: true,
      tickets: tickets.map((t) => {
        const linkedPurchase = t.purchaseId ? purchaseMap.get(t.purchaseId.toString()) : null
        return {
          id: t._id.toString(),
          ticketNumber: t.ticketNumber,
          userId: t.userId.toString(),
          userEmail: t.userEmail,
          userName: t.userName,
          subject: t.subject,
          category: t.category,
          priority: t.priority,
          status: t.status,
          purchaseId: t.purchaseId ? t.purchaseId.toString() : undefined,
          proxyLabel: t.proxyLabel || undefined,
          proxyRefunded: Boolean(linkedPurchase?.refunded),
          messages: t.messages.map((m) => ({
            id: m._id.toString(),
            senderRole: m.senderRole,
            senderName: m.senderName,
            message: m.message,
            createdAt: m.createdAt,
          })),
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
        }
      }),
    })
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: error.message || "Failed to fetch tickets" }, { status })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { ticketId, status, priority, approveRefund } = body

    if (!ticketId || !ObjectId.isValid(ticketId)) {
      return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 })
    }

    const db = await getDb()
    const ticket = await db
      .collection<SupportTicket>("support_tickets")
      .findOne({ _id: new ObjectId(ticketId) })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Handle Admin Manual Refund Approval -> Credits Customer Bambi Proxy Balance (Section 5, 6, 9)
    if (approveRefund) {
      if (!ticket.purchaseId) {
        return NextResponse.json(
          { error: "No proxy was selected in this ticket." },
          { status: 400 }
        )
      }

      const purchase = await db
        .collection<ProxyPurchase>("purchases")
        .findOne({ _id: ticket.purchaseId, userId: ticket.userId })

      if (!purchase) {
        return NextResponse.json({ error: "Linked proxy purchase not found." }, { status: 404 })
      }

      if (purchase.refunded) {
        return NextResponse.json(
          { error: "A refund has already been issued for this proxy." },
          { status: 400 }
        )
      }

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
          { error: "Unable to determine proxy purchase amount." },
          { status: 400 }
        )
      }

      const now = new Date()
      const markRes = await db.collection<ProxyPurchase>("purchases").updateOne(
        { _id: purchase._id, refunded: { $ne: true } },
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

      const customer = await db.collection<User>("users").findOne({ _id: ticket.userId })
      const balanceBefore = customer?.balance || 0
      const balanceAfter = balanceBefore + refundAmount

      await db.collection<User>("users").updateOne(
        { _id: ticket.userId },
        { $inc: { balance: refundAmount } }
      )

      const ledgerEntry: WalletLedger = {
        _id: new ObjectId(),
        userId: ticket.userId,
        amount: refundAmount,
        type: "refund",
        reference: `REFUND-${ticket.ticketNumber}`,
        balanceBefore,
        balanceAfter,
        createdAt: now,
      }
      await db.collection<WalletLedger>("wallet_ledgers").insertOne(ledgerEntry)

      await db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: ticket.userId,
        title: "Refund Ticket Approved",
        message: `Your refund request (${ticket.ticketNumber}) for proxy ${purchase.proxy.ip}:${purchase.proxy.port} has been approved. KES ${refundAmount.toLocaleString()} has been credited to your Bambi Proxy balance.`,
        type: "success",
        read: false,
        createdAt: now,
      })

      const systemReply: SupportTicketMessage = {
        _id: new ObjectId(),
        senderId: admin._id,
        senderRole: admin.role,
        senderName: admin.name || "Bambi Proxy Support",
        message: `Refund approved: KES ${refundAmount.toLocaleString()} has been credited directly to your Bambi Proxy account balance.`,
        createdAt: now,
      }

      await db.collection<SupportTicket>("support_tickets").updateOne(
        { _id: ticket._id },
        {
          $set: { status: "resolved", updatedAt: now },
          $push: { messages: systemReply },
        }
      )

      return NextResponse.json({ success: true, refundAmount })
    }

    const updateFields: Record<string, any> = { updatedAt: new Date() }
    if (status && ["open", "in_progress", "resolved", "closed"].includes(status)) {
      updateFields.status = status
    }
    if (priority && ["low", "medium", "high", "urgent"].includes(priority)) {
      updateFields.priority = priority
    }

    await db
      .collection<SupportTicket>("support_tickets")
      .updateOne({ _id: new ObjectId(ticketId) }, { $set: updateFields })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: error.message || "Failed to update ticket" }, { status })
  }
}
