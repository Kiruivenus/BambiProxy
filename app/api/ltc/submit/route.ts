import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { LtcPayment, TopUp, Transaction } from "@/lib/types"
import { sendTelegramAlert } from "@/lib/telegram"

export async function GET() {
  try {
    const user = await requireAuth()
    const db = await getDb()

    const [settings, payments] = await Promise.all([
      db.collection("website_settings").findOne({}),
      db
        .collection<LtcPayment>("ltc_payments")
        .find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .toArray(),
    ])

    return NextResponse.json({
      success: true,
      ltcAddress: settings?.ltcAddress || "",
      kesToUsdRate: settings?.kesToUsdRate || 130,
      payments: payments.map((p) => ({
        id: p._id.toString(),
        amountLtc: p.amountLtc,
        amountUsd: p.amountUsd,
        amountKes: p.amountKes,
        customerTxId: p.customerTxId,
        status: p.status,
        adminNotes: p.adminNotes,
        createdAt: p.createdAt,
      })),
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to load LTC details" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { amountKes, amountLtc, customerTxId } = body

    const cleanTxId = String(customerTxId || "").trim()
    const parsedKes = Math.floor(Number(amountKes) || 0)
    const parsedLtc = Number(amountLtc) || 0

    if (!cleanTxId || cleanTxId.length < 16) {
      return NextResponse.json(
        { error: "Please provide a valid Litecoin Blockchain Transaction Hash (TxID)." },
        { status: 400 }
      )
    }

    if (parsedKes < 100) {
      return NextResponse.json({ error: "Minimum Litecoin deposit equivalent is KES 100." }, { status: 400 })
    }

    const db = await getDb()

    // Prevent duplicate TxID submissions
    const existing = await db.collection<LtcPayment>("ltc_payments").findOne({ customerTxId: cleanTxId })
    if (existing) {
      return NextResponse.json(
        { error: "This Litecoin transaction hash has already been submitted." },
        { status: 400 }
      )
    }

    const settings = await db.collection("website_settings").findOne({})
    const receivingAddress = settings?.ltcAddress || "BAMBI_LTC_WALLET"
    const kesToUsdRate = settings?.kesToUsdRate || 130
    const amountUsd = Math.round((parsedKes / kesToUsdRate) * 100) / 100

    const topUpId = new ObjectId()
    const ltcPaymentId = new ObjectId()

    const topUp: TopUp = {
      _id: topUpId,
      userId: user._id,
      amount: parsedKes,
      currency: "KES",
      paymentMethod: "ltc",
      ltcTransactionId: cleanTxId,
      status: "pending_verification",
      createdAt: new Date(),
    }

    const ltcPayment: LtcPayment = {
      _id: ltcPaymentId,
      topUpId,
      userId: user._id,
      userEmail: user.email,
      amountLtc: parsedLtc,
      amountUsd,
      amountKes: parsedKes,
      receivingAddress,
      customerTxId: cleanTxId,
      status: "pending_verification",
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const ltcRef = `LTC-${ltcPaymentId.toString().slice(-8).toUpperCase()}`

    const txRecord: Transaction = {
      _id: new ObjectId(),
      userId: user._id,
      transactionId: cleanTxId,
      receiptNumber: cleanTxId,
      reference: ltcRef,
      amount: parsedKes,
      currency: "KES",
      provider: "Litecoin",
      status: "PENDING",
      paymentMethod: "ltc",
      resultDescription: "Pending blockchain & admin verification",
      createdAt: new Date(),
      updatedAt: new Date(),
      type: "deposit",
      targetId: topUpId,
    }

    await Promise.all([
      db.collection<TopUp>("topups").insertOne(topUp),
      db.collection<LtcPayment>("ltc_payments").insertOne(ltcPayment),
      db.collection<Transaction>("transactions").insertOne(txRecord),
      db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: user._id,
        title: "LTC Deposit Submitted",
        message: `Your Litecoin deposit of KES ${parsedKes.toLocaleString()} ($${amountUsd}) is pending verification.`,
        type: "info",
        read: false,
        createdAt: new Date(),
      }),
    ])

    sendTelegramAlert(
      `🪙 <b>Bambi Proxy — NEW LITECOIN DEPOSIT SUBMITTED</b>\n\n` +
        `<b>Customer:</b> ${user.email}\n` +
        `<b>Amount:</b> KES ${parsedKes.toLocaleString()} (~$${amountUsd})\n` +
        `<b>LTC Reported:</b> ${parsedLtc || "N/A"} LTC\n` +
        `<b>TxID:</b> <code>${cleanTxId}</code>\n\n` +
        `Review & approve in Admin Dashboard → LTC Payments.`
    ).catch(() => {})

    return NextResponse.json({
      success: true,
      payment: {
        id: ltcPaymentId.toString(),
        status: "pending_verification",
      },
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[LTC Submit] Error:", error)
    return NextResponse.json({ error: "Failed to submit Litecoin payment" }, { status: 500 })
  }
}

