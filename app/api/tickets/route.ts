import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { SupportTicket, SupportTicketMessage } from "@/lib/types"
import { sendTelegramAlert } from "@/lib/telegram"

export async function GET() {
  try {
    const user = await requireAuth()
    const db = await getDb()

    const tickets = await db
      .collection<SupportTicket>("support_tickets")
      .find({ userId: user._id })
      .sort({ updatedAt: -1 })
      .toArray()

    return NextResponse.json({
      success: true,
      tickets: tickets.map((t) => ({
        id: t._id.toString(),
        ticketNumber: t.ticketNumber,
        subject: t.subject,
        category: t.category,
        priority: t.priority,
        status: t.status,
        messages: t.messages.map((m) => ({
          id: m._id.toString(),
          senderRole: m.senderRole,
          senderName: m.senderName,
          message: m.message,
          createdAt: m.createdAt,
        })),
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to load tickets" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { subject, category = "general", priority = "medium", message } = body

    if (!subject?.trim() || !message?.trim()) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 })
    }

    const db = await getDb()
    const ticketId = new ObjectId()
    const ticketNumber = `TKT-${Math.floor(100000 + Math.random() * 900000)}`

    const initialMessage: SupportTicketMessage = {
      _id: new ObjectId(),
      senderId: user._id,
      senderRole: user.role,
      senderName: user.name || user.email,
      message: message.trim(),
      createdAt: new Date(),
    }

    const validCategories = ["general", "residential_proxy", "static_isp_proxy", "payment", "replacement", "other"] as const
    const validPriorities = ["low", "medium", "high", "urgent"] as const

    const safeCategory = validCategories.includes(category) ? category : "general"
    const safePriority = validPriorities.includes(priority) ? priority : "medium"

    const ticket: SupportTicket = {
      _id: ticketId,
      ticketNumber,
      userId: user._id,
      userEmail: user.email,
      userName: user.name || user.email,
      subject: subject.trim(),
      category: safeCategory,
      priority: safePriority,
      status: "open",
      messages: [initialMessage],
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.collection<SupportTicket>("support_tickets").insertOne(ticket)

    sendTelegramAlert(
      `🎫 <b>BAMBI PROXY — NEW SUPPORT TICKET</b>\n\n` +
        `<b>Ticket:</b> ${ticketNumber} (${safePriority.toUpperCase()})\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Category:</b> ${safeCategory}\n` +
        `<b>Subject:</b> ${subject.trim()}`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      ticket: {
        id: ticketId.toString(),
        ticketNumber,
      },
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[Create Ticket] Error:", error)
    return NextResponse.json({ error: "Failed to create support ticket" }, { status: 500 })
  }
}

