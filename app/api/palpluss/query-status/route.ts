import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateUnique4DigitCode } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import type { Db } from "mongodb"
import { ObjectId } from "mongodb"
import type { Order, Proxy, ProxyPurchase, Transaction, WalletLedger } from "@/lib/types"
import { queryTransaction } from "@/lib/palpluss"
import { sendDepositSuccessfulEmail, sendDepositFailedEmail } from "@/lib/mail"
import { fulfillPaidProxyOrder } from "@/lib/fulfillment"
import { sendTelegramAlert } from "@/lib/telegram"

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth()
    const { searchParams } = new URL(request.url)
    
    // Accept reference, checkoutRequestId, transactionId, or orderId
    let reference = searchParams.get("reference")
    let checkoutRequestId = searchParams.get("checkoutRequestId")
    let transactionId = searchParams.get("transactionId")
    let orderId = searchParams.get("orderId")
    
    if (reference === "undefined" || !reference) reference = null
    if (checkoutRequestId === "undefined" || !checkoutRequestId) checkoutRequestId = null
    if (transactionId === "undefined" || !transactionId) transactionId = null
    if (orderId === "undefined" || !orderId) orderId = null
    
    if (!reference && !checkoutRequestId && !transactionId && !orderId) {
      return NextResponse.json({ error: "Query parameter is required" }, { status: 400 })
    }

    const db = await getDb()

    // 1. Direct check on orderId if provided
    if (orderId && ObjectId.isValid(orderId)) {
      const orderObjId = new ObjectId(orderId)
      const orderDoc = await db.collection<Order>("orders").findOne({ _id: orderObjId, userId: user._id })
      if (orderDoc) {
        const ordStat = orderDoc.status as string
        if (ordStat === "paid" || ordStat === "completed" || ordStat === "fulfilled" || ordStat === "active") {
          return NextResponse.json({ 
            status: "completed", 
            receiptNumber: orderDoc.mpesaReceiptNumber || "COMPLETED" 
          })
        }
        if (orderDoc.status === "failed" || orderDoc.status === "cancelled") {
          return NextResponse.json({ 
            status: "failed", 
            error: orderDoc.failureReason || "Payment was cancelled or failed." 
          })
        }
        // Also check if purchases have already been created
        const purchaseCount = await db.collection("purchases").countDocuments({ orderId: orderObjId, userId: user._id })
        if (purchaseCount > 0) {
          return NextResponse.json({ 
            status: "completed", 
            receiptNumber: orderDoc.mpesaReceiptNumber || "PROVISIONED" 
          })
        }
      }
    }
    
    // 2. Build multi-field search for transaction
    const orConditions: any[] = []
    if (reference) orConditions.push({ reference })
    if (checkoutRequestId) {
      orConditions.push({ providerCheckoutId: checkoutRequestId })
      orConditions.push({ transactionId: checkoutRequestId })
    }
    if (transactionId) {
      orConditions.push({ transactionId })
      orConditions.push({ providerCheckoutId: transactionId })
    }
    if (orderId && ObjectId.isValid(orderId)) {
      orConditions.push({ targetId: new ObjectId(orderId) })
    }

    let transaction: any = null
    if (orConditions.length > 0) {
      transaction = await db.collection<Transaction>("transactions").findOne({
        userId: user._id,
        $or: orConditions,
      })
    }

    // Fallback: check most recent transaction for this user in last 10 minutes
    if (!transaction) {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
      transaction = await db.collection<Transaction>("transactions").findOne({
        userId: user._id,
        createdAt: { $gte: tenMinutesAgo },
      }, { sort: { createdAt: -1 } })
    }

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    // Verify ownership
    if (transaction.userId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If already finalized, return immediately
    if (transaction.status === "SUCCESS") {
      return NextResponse.json({ 
        status: "completed", 
        receiptNumber: transaction.receiptNumber 
      })
    }
    if (transaction.status === "FAILED" || transaction.status === "CANCELLED" || transaction.status === "EXPIRED") {
      return NextResponse.json({ 
        status: "failed", 
        error: transaction.resultDescription || "Transaction failed or was cancelled." 
      })
    }

    // Also check if target order has completed
    if (transaction.targetId && transaction.type === "proxy") {
      const targetOrder = await db.collection<Order>("orders").findOne({ _id: transaction.targetId })
      const targetStat = (targetOrder?.status || "") as string
      if (targetOrder && (targetStat === "paid" || targetStat === "completed" || targetStat === "fulfilled" || targetStat === "active")) {
        return NextResponse.json({
          status: "completed",
          receiptNumber: targetOrder.mpesaReceiptNumber || transaction.receiptNumber || "COMPLETED",
        })
      }
    }

    // If still pending/processing and has a provider transaction ID or checkout ID, query PalPluss directly
    const queryId = transaction.transactionId || transaction.providerCheckoutId
    if (queryId && (transaction.status === "PENDING" || transaction.status === "PROCESSING")) {
      try {
        console.log(`[Query Status API] Polling PalPluss API directly for transaction: ${queryId}`)
        const apiStatus = await queryTransaction(queryId)
        
        if (apiStatus.success && apiStatus.status !== "PENDING" && apiStatus.status !== "PROCESSING") {
          // Re-fetch in case a webhook completed it in the background while we queried
          const latestTx = await db.collection<Transaction>("transactions").findOne({ _id: transaction._id })
          if (latestTx && (latestTx.status === "SUCCESS" || latestTx.status === "FAILED")) {
            return NextResponse.json({ 
              status: latestTx.status === "SUCCESS" ? "completed" : "failed", 
              receiptNumber: latestTx.receiptNumber,
              error: latestTx.resultDescription
            })
          }

          const isFinalSuccess = 
            apiStatus.status === "SUCCESS" || 
            apiStatus.status === "COMPLETED" || 
            apiStatus.status === "PAID" || 
            apiStatus.resultCode === "0"
          const receiptNumber = apiStatus.receiptNumber || "QUERY_" + transaction.reference
          
          if (isFinalSuccess) {
            // Atomically update Transaction status from pending/processing to SUCCESS
            const updateResult = await db.collection<Transaction>("transactions").updateOne(
              { 
                _id: transaction._id, 
                status: { $in: ["PENDING", "PROCESSING"] } 
              },
              {
                $set: {
                  status: "SUCCESS",
                  receiptNumber,
                  resultCode: apiStatus.resultCode,
                  resultDescription: apiStatus.resultDescription,
                  processedAt: new Date(),
                  updatedAt: new Date(),
                },
              }
            )

            if (updateResult.modifiedCount > 0) {
              // Update Target
              if (transaction.type === "deposit") {
                const userData = await db.collection("users").findOne({ _id: transaction.userId })
                if (userData) {
                  const balanceBefore = userData.balance || 0
                  const balanceAfter = balanceBefore + transaction.amount

                  await db.collection("users").updateOne(
                    { _id: transaction.userId },
                    { $inc: { balance: transaction.amount } }
                  )

                  // Ledger
                  const ledger: WalletLedger = {
                    _id: new ObjectId(),
                    userId: transaction.userId,
                    amount: transaction.amount,
                    type: "deposit",
                    reference: transaction.reference,
                    transactionId: transaction._id,
                    balanceBefore,
                    balanceAfter,
                    createdAt: new Date(),
                  }
                  await db.collection("wallet_ledgers").insertOne(ledger)

                  // Topup Status
                  await db.collection("topups").updateOne(
                    { _id: transaction.targetId },
                    {
                      $set: {
                        status: "completed",
                        mpesaReceiptNumber: receiptNumber,
                        completedAt: new Date(),
                      },
                    }
                  )

                  // In-app Notification
                  await db.collection("notifications").insertOne({
                    _id: new ObjectId(),
                    userId: transaction.userId,
                    title: "Deposit Successful",
                    message: `Your deposit of KES ${transaction.amount.toLocaleString()} was successful.`,
                    type: "success",
                    read: false,
                    createdAt: new Date(),
                  })

                  sendDepositSuccessfulEmail(userData.email, userData.name || userData.email, transaction.amount, transaction.reference, receiptNumber).catch((e) =>
                    console.error("Failed to send query success email:", e)
                  )
                  sendTelegramAlert(
                    `💰 <b>Bambi Proxy — M-PESA DEPOSIT</b>\n\n` +
                      `<b>Customer:</b> ${userData.email}\n` +
                      `<b>Amount:</b> KES ${transaction.amount.toLocaleString()}\n` +
                      `<b>Receipt:</b> ${receiptNumber || transaction.reference}`
                  ).catch(() => {})
                }
              } else if (transaction.type === "proxy") {
                const order = await db.collection<Order>("orders").findOne({ _id: transaction.targetId })
                if (order && order.status === "pending") {
                  await fulfillPaidProxyOrder(db, order, receiptNumber)
                }
              } else if (transaction.type === "email") {
                const emailOrder = await db.collection("emailOrders").findOne({ _id: transaction.targetId })
                if (emailOrder && emailOrder.status === "pending") {
                  const availableEmails = await db
                    .collection("emails")
                    .find({
                      domainId: emailOrder.domainId,
                      status: "available",
                    })
                    .limit(emailOrder.quantity)
                    .toArray()

                  if (availableEmails.length >= emailOrder.quantity) {
                    const emailIds = availableEmails.map((e) => e._id)
                    await db.collection("emails").updateMany(
                      { _id: { $in: emailIds } },
                      { $set: { status: "sold" } }
                    )

                    await db.collection("emailPurchases").insertOne({
                      userId: emailOrder.userId,
                      orderId: emailOrder._id,
                      emails: availableEmails.map((e) => ({
                        emailAddress: e.emailAddress,
                        password: e.password,
                        domain: e.domain,
                        server: e.server,
                      })),
                      quantity: emailOrder.quantity,
                      domain: emailOrder.domain,
                      totalPrice: emailOrder.totalPrice,
                      purchasedAt: new Date(),
                    })

                    await db.collection("emailOrders").updateOne(
                      { _id: emailOrder._id },
                      {
                        $set: {
                          status: "completed",
                          mpesaReceiptNumber: receiptNumber,
                          updatedAt: new Date(),
                        },
                      }
                    )
                  }
                }
              }
            }

            return NextResponse.json({ 
              status: "completed", 
              receiptNumber 
            })
          } else {
            // If failed, cancelled, or declined
            if (apiStatus.status === "FAILED" || apiStatus.status === "CANCELLED" || apiStatus.resultCode === "1032") {
              await db.collection<Transaction>("transactions").updateOne(
                { _id: transaction._id },
                {
                  $set: {
                    status: "FAILED",
                    resultCode: apiStatus.resultCode,
                    resultDescription: apiStatus.resultDescription || "Payment cancelled or declined",
                    updatedAt: new Date(),
                  },
                }
              )
              if (transaction.targetId && transaction.type === "proxy") {
                await db.collection("orders").updateOne(
                  { _id: transaction.targetId },
                  { $set: { status: "failed", failureReason: apiStatus.resultDescription || "Payment cancelled by user." } }
                )
              }
              return NextResponse.json({ 
                status: "failed", 
                error: apiStatus.resultDescription || "Transaction failed or was cancelled." 
              })
            }
          }
        }
      } catch (pollErr: any) {
        console.error(`[Query Status API] Failed to query PalPluss:`, pollErr.message)
      }
    }

    // Default response if still pending
    return NextResponse.json({ 
      status: "pending", 
      message: "Waiting for payment authorization on your phone..." 
    })
  } catch (error: any) {
    console.error("Query status error:", error)
    return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 })
  }
}
