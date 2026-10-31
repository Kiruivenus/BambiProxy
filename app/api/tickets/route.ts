import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { ProxyPurchase, SupportTicket, SupportTicketMessage } from "@/lib/types"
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
        proxyLabel: t.proxyLabel || "",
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
    const { subject, category = "general", priority = "medium", message, purchaseId } = body

    if (!subject?.trim() || !message?.trim()) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 })
    }

    const db = await getDb()
    const trimmedSubject = subject.trim()
    const isRefundRequest =
      category === "refund" || trimmedSubject.toLowerCase().startsWith("refund")

    let linkedPurchase: ProxyPurchase | null = null
    let proxyLabel = ""

    if (purchaseId && ObjectId.isValid(purchaseId)) {
      linkedPurchase = await db.collection<ProxyPurchase>("purchases").findOne({
        _id: new ObjectId(purchaseId),
        userId: user._id,
      })
      if (linkedPurchase) {
        proxyLabel = `#${linkedPurchase.uniqueCode || linkedPurchase._id.toString().slice(-4)} (${linkedPurchase.proxy.ip}:${linkedPurchase.proxy.port} — ${linkedPurchase.proxy.country})`
      }
    }

    // Enforce Official BAMBI PROXY Refund Ticket Rules (Sections 5, 6, 8)
    if (isRefundRequest) {
      if (!linkedPurchase) {
        return NextResponse.json(
          { error: "Refund Policy: Please select the affected proxy in the refund ticket." },
          { status: 400 }
        )
      }

      if (!/^refund\b/i.test(trimmedSubject)) {
        return NextResponse.json(
          { error: "Refund Policy: The support ticket subject must be marked 'Refund'." },
          { status: 400 }
        )
      }

      if (linkedPurchase.refunded) {
        return NextResponse.json(
          { error: "Refund Policy: A refund has already been issued for this proxy." },
          { status: 400 }
        )
      }

      const elapsedMs = Date.now() - new Date(linkedPurchase.purchasedAt).getTime()
      const fiveHoursMs = 5 * 60 * 60 * 1000
      if (elapsedMs > fiveHoursMs) {
        return NextResponse.json(
          {
            error:
              "Refund Policy: All refund tickets must be created within five (5) hours after purchase.",
          },
          { status: 400 }
        )
      }

      const existingRefundTicket = await db.collection<SupportTicket>("support_tickets").findOne({
        userId: user._id,
        purchaseId: linkedPurchase._id,
        category: "refund",
      })

      if (linkedPurchase.refundTicketId || existingRefundTicket) {
        return NextResponse.json(
          { error: "Refund Policy: Only one refund ticket is allowed per proxy." },
          { status: 400 }
        )
      }
    }

    const ticketId = new ObjectId()
    const ticketNumber = `TKT-${Math.floor(100000 + Math.random() * 900000)}`

    const messageContent = proxyLabel
      ? `[Selected Proxy: ${proxyLabel}]\n\n${message.trim()}`
      : message.trim()

    const initialMessage: SupportTicketMessage = {
      _id: new ObjectId(),
      senderId: user._id,
      senderRole: user.role,
      senderName: user.name || user.email,
      message: messageContent,
      createdAt: new Date(),
    }

    const validCategories = [
      "general",
      "residential_proxy",
      "static_isp_proxy",
      "payment",
      "replacement",
      "refund",
      "other",
    ] as const
    const validPriorities = ["low", "medium", "high", "urgent"] as const

    const safeCategory = isRefundRequest
      ? "refund"
      : validCategories.includes(category)
        ? category
        : "general"
    const safePriority = validPriorities.includes(priority) ? priority : "medium"

    const ticket: SupportTicket = {
      _id: ticketId,
      ticketNumber,
      userId: user._id,
      userEmail: user.email,
      userName: user.name || user.email,
      subject: trimmedSubject,
      category: safeCategory,
      priority: safePriority,
      status: "open",
      ...(linkedPurchase ? { purchaseId: linkedPurchase._id, proxyLabel } : {}),
      messages: [initialMessage],
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.collection<SupportTicket>("support_tickets").insertOne(ticket)

    if (isRefundRequest && linkedPurchase) {
      await db
        .collection<ProxyPurchase>("purchases")
        .updateOne({ _id: linkedPurchase._id }, { $set: { refundTicketId: ticketId } })
    }

    sendTelegramAlert(
      `🎫 <b>BAMBI PROXY — NEW SUPPORT TICKET</b>\n\n` +
        `<b>Ticket:</b> ${ticketNumber} (${safePriority.toUpperCase()})\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Category:</b> ${safeCategory}\n` +
        (proxyLabel ? `<b>Proxy:</b> ${proxyLabel}\n` : "") +
        `<b>Subject:</b> ${trimmedSubject}`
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
