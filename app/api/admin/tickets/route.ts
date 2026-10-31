import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { SupportTicket } from "@/lib/types"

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

    return NextResponse.json({
      success: true,
      tickets: tickets.map((t) => ({
        id: t._id.toString(),
        ticketNumber: t.ticketNumber,
        userId: t.userId.toString(),
        userEmail: t.userEmail,
        userName: t.userName,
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
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: error.message || "Failed to fetch tickets" }, { status })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const { ticketId, status, priority } = body

    if (!ticketId || !ObjectId.isValid(ticketId)) {
      return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 })
    }

    const updateFields: Record<string, any> = { updatedAt: new Date() }
    if (status && ["open", "in_progress", "resolved", "closed"].includes(status)) {
      updateFields.status = status
    }
    if (priority && ["low", "medium", "high", "urgent"].includes(priority)) {
      updateFields.priority = priority
    }

    const db = await getDb()
    await db
      .collection<SupportTicket>("support_tickets")
      .updateOne({ _id: new ObjectId(ticketId) }, { $set: updateFields })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: error.message || "Failed to update ticket" }, { status })
  }
}

