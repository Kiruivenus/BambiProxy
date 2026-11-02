import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { LtcPayment, TopUp, Transaction, WalletLedger } from "@/lib/types"

export async function GET() {
  try {
    await requireAdmin()
    const db = await getDb()

    const [payments, pendingCount] = await Promise.all([
      db
        .collection<LtcPayment>("ltc_payments")
        .find({})
        .sort({ createdAt: -1 })
        .limit(200)
        .toArray(),
      db
        .collection<LtcPayment>("ltc_payments")
        .countDocuments({ status: "pending_verification" }),
    ])

    return NextResponse.json({
      success: true,
      pendingCount,
      payments: payments.map((p) => ({
        id: p._id.toString(),
        userId: p.userId.toString(),
        userEmail: p.userEmail,
        amountLtc: p.amountLtc,
        amountUsd: p.amountUsd,
        amountKes: p.amountKes,
        receivingAddress: p.receivingAddress,
        customerTxId: p.customerTxId,
        status: p.status,
        adminNotes: p.adminNotes,
        verifiedAt: p.verifiedAt,
        createdAt: p.createdAt,
      })),
    })
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: error.message || "Failed to fetch LTC payments" }, { status })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { paymentId, action, adminNotes, overrideKes } = body

    if (!paymentId || (action !== "approve" && action !== "reject")) {
      return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 })
    }

    const db = await getDb()
    const paymentObjId = new ObjectId(paymentId)

    const payment = await db.collection<LtcPayment>("ltc_payments").findOne({ _id: paymentObjId })
    if (!payment) {
      return NextResponse.json({ error: "LTC payment record not found" }, { status: 404 })
    }

    if (payment.status !== "pending_verification") {
      return NextResponse.json({ error: "This payment has already been reviewed" }, { status: 400 })
    }

    const finalKes = overrideKes && Number(overrideKes) > 0 ? Math.floor(Number(overrideKes)) : payment.amountKes

    if (action === "approve") {
      // Atomically mark approved
      const lockRes = await db.collection<LtcPayment>("ltc_payments").updateOne(
        { _id: paymentObjId, status: "pending_verification" },
        {
          $set: {
            status: "approved",
            amountKes: finalKes,
            adminNotes: adminNotes || "Verified on Litecoin blockchain",
            verifiedBy: admin._id,
            verifiedAt: new Date(),
            updatedAt: new Date(),
          },
        }
      )

      if (lockRes.modifiedCount === 0) {
        return NextResponse.json({ error: "Already processed concurrently" }, { status: 400 })
      }

      // Credit user wallet balance
      const userDoc = await db.collection("users").findOne({ _id: payment.userId })
      const balanceBefore = userDoc?.balance || 0
      const balanceAfter = balanceBefore + finalKes

      await db.collection("users").updateOne({ _id: payment.userId }, { $inc: { balance: finalKes } })

      // Wallet Ledger audit
      const ledger: WalletLedger = {
        _id: new ObjectId(),
        userId: payment.userId,
        amount: finalKes,
        type: "deposit",
        reference: `LTC-${payment._id.toString().slice(-8).toUpperCase()}`,
        balanceBefore,
        balanceAfter,
        createdAt: new Date(),
      }
      await db.collection<WalletLedger>("wallet_ledgers").insertOne(ledger)

      // Update TopUp & Transaction records
      if (payment.topUpId) {
        await Promise.all([
          db.collection<TopUp>("topups").updateOne(
            { _id: payment.topUpId },
            {
              $set: {
                status: "completed",
                amount: finalKes,
                completedAt: new Date(),
              },
            }
          ),
          db.collection<Transaction>("transactions").updateOne(
            { targetId: payment.topUpId },
            {
              $set: {
                status: "SUCCESS",
                amount: finalKes,
                receiptNumber: payment.customerTxId,
                transactionId: payment.customerTxId,
                resultDescription: "Litecoin deposit verified",
                processedAt: new Date(),
                updatedAt: new Date(),
              },
            }
          ),
        ])
      }

      // Notify customer
      await db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: payment.userId,
        title: "LTC Deposit Approved",
        message: `Your Litecoin payment was verified! KES ${finalKes.toLocaleString()} has been credited to your Bambi Proxy wallet.`,
        type: "success",
        read: false,
        createdAt: new Date(),
      })

      return NextResponse.json({ success: true, status: "approved" })
    } else {
      // Reject
      await db.collection<LtcPayment>("ltc_payments").updateOne(
        { _id: paymentObjId, status: "pending_verification" },
        {
          $set: {
            status: "rejected",
            adminNotes: adminNotes || "Transaction could not be verified on blockchain",
            verifiedBy: admin._id,
            verifiedAt: new Date(),
            updatedAt: new Date(),
          },
        }
      )

      if (payment.topUpId) {
        await Promise.all([
          db.collection<TopUp>("topups").updateOne(
            { _id: payment.topUpId },
            {
              $set: {
                status: "failed",
                failureReason: adminNotes || "LTC verification rejected",
              },
            }
          ),
          db.collection<Transaction>("transactions").updateOne(
            { targetId: payment.topUpId },
            {
              $set: {
                status: "FAILED",
                resultDescription: adminNotes || "Litecoin verification rejected",
                updatedAt: new Date(),
              },
            }
          ),
        ])
      }

      await db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: payment.userId,
        title: "LTC Deposit Rejected",
        message: `Your Litecoin payment submission was declined: ${adminNotes || "Invalid or unconfirmed TxID"}.`,
        type: "error",
        read: false,
        createdAt: new Date(),
      })

      return NextResponse.json({ success: true, status: "rejected" })
    }
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : 500
    console.error("[Admin LTC Review] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to review LTC payment" }, { status })
  }
}

