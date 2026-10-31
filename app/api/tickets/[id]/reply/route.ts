import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { SupportTicket, SupportTicketMessage } from "@/lib/types"
import { sendTelegramAlert } from "@/lib/telegram"

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await requireAuth()
    const resolvedParams = context.params instanceof Promise ? await context.params : context.params
    const ticketIdStr = resolvedParams.id

    if (!ObjectId.isValid(ticketIdStr)) {
      return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 })
    }

    const body = await request.json()
    const { message } = body

    if (!message?.trim()) {
      return NextResponse.json({ error: "Reply message cannot be empty" }, { status: 400 })
    }

    const db = await getDb()
    const ticketId = new ObjectId(ticketIdStr)

    const ticket = await db.collection<SupportTicket>("support_tickets").findOne({ _id: ticketId })
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    const isAdmin = user.role === "admin" || user.role === "superadmin"
    if (!isAdmin && ticket.userId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const replyMsg: SupportTicketMessage = {
      _id: new ObjectId(),
      senderId: user._id,
      senderRole: user.role,
      senderName: isAdmin ? `${user.name || "Bambi Proxy Support"} (Staff)` : user.name || user.email,
      message: message.trim(),
      createdAt: new Date(),
    }

    const nextStatus = isAdmin ? "in_progress" : ticket.status === "resolved" ? "open" : ticket.status

    await db.collection<SupportTicket>("support_tickets").updateOne(
      { _id: ticketId },
      {
        $push: { messages: replyMsg },
        $set: { status: nextStatus, updatedAt: new Date() },
      }
    )

    if (isAdmin) {
      await db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: ticket.userId,
        title: `Support Reply (${ticket.ticketNumber})`,
        message: `Our team replied to your ticket "${ticket.subject}".`,
        type: "info",
        read: false,
        createdAt: new Date(),
      })
    } else {
      sendTelegramAlert(
        `💬 <b>Bambi Proxy — CUSTOMER TICKET REPLY</b>\n\n` +
          `<b>Ticket:</b> ${ticket.ticketNumber}\n` +
          `<b>Customer:</b> ${user.email}\n` +
          `<b>Message:</b> ${message.trim().substring(0, 200)}`
      ).catch(() => {})
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[Ticket Reply] Error:", error)
    return NextResponse.json({ error: "Failed to post reply" }, { status: 500 })
  }
}

