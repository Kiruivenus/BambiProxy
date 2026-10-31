import { ObjectId, type Db } from "mongodb"
import { generateUnique4DigitCode } from "./mongodb"
import type { Order, Proxy, ProxyCategory, ProxyPurchase, WalletLedger } from "./types"
import { sendTelegramAlert, checkAndNotifyLowStock } from "./telegram"

export function buildCategoryFilter(category: ProxyCategory = "residential"): any {
  if (category === "static_isp") {
    return { category: "static_isp" }
  }
  if (category === "fb_marketplace") {
    return { category: "fb_marketplace" }
  }
  return {
    $or: [{ category: "residential" }, { category: { $exists: false } }, { category: null }],
  }
}

export async function findAvailableProxies(
  db: Db,
  country: string,
  userId: ObjectId,
  category: ProxyCategory = "residential",
  quantity: number = 1,
  excludeUsed: boolean = true
): Promise<Proxy[]> {
  const purchaseFilter: any = { userId }
  if (!excludeUsed) {
    purchaseFilter.expiresAt = { $gt: new Date() }
  }

  const userPurchases = await db
    .collection<ProxyPurchase>("purchases")
    .find(purchaseFilter)
    .toArray()

  const purchasedProxyIds = userPurchases.map((p: ProxyPurchase) => p.proxyId).filter(Boolean)
  const usedIps = excludeUsed
    ? Array.from(new Set(userPurchases.map((p: ProxyPurchase) => p.proxy?.ip).filter(Boolean)))
    : []
  const categoryFilter = buildCategoryFilter(category)
  const exclusionFilter: any = {
    _id: { $nin: purchasedProxyIds },
    ...(usedIps.length > 0 ? { ip: { $nin: usedIps } } : {}),
  }

  const now = new Date()
  const sixHoursFromNow = new Date(now.getTime() + 6 * 60 * 60 * 1000)

  // First try fresh proxies (> 6 hours left)
  const freshProxies = await db
    .collection<Proxy>("proxies")
    .find({
      country,
      ...categoryFilter,
      isActive: true,
      status: { $nin: ["expired", "dead"] },
      expiresAt: { $gt: sixHoursFromNow },
      $expr: { $lt: ["$currentUsage", "$maxUsage"] },
      ...exclusionFilter,
    } as any)
    .sort({ expiresAt: -1 })
    .limit(quantity)
    .toArray()

  if (freshProxies.length >= quantity) {
    return freshProxies
  }

  // Fallback to include any valid unexpired proxies not already in freshProxies
  const alreadyPickedIds = [...purchasedProxyIds, ...freshProxies.map((p) => p._id)]
  const remainingNeeded = quantity - freshProxies.length

  const extraProxies = await db
    .collection<Proxy>("proxies")
    .find({
      country,
      ...categoryFilter,
      isActive: true,
      status: { $nin: ["expired", "dead"] },
      expiresAt: { $gt: now },
      $expr: { $lt: ["$currentUsage", "$maxUsage"] },
      _id: { $nin: alreadyPickedIds },
      ...(usedIps.length > 0 ? { ip: { $nin: usedIps } } : {}),
    } as any)
    .sort({ expiresAt: -1 })
    .limit(remainingNeeded)
    .toArray()

  return [...freshProxies, ...extraProxies]
}

/**
 * Atomically fulfills a paid M-Pesa proxy order.
 * If stock ran out between order creation and payment callback, automatically credits
 * the unfulfilled portion directly to the customer's wallet balance with full ledger audit.
 */
export async function fulfillPaidProxyOrder(
  db: Db,
  order: Order,
  receiptNumber?: string
): Promise<{ allocatedCount: number; refundedAmount: number }> {
  const category: ProxyCategory = order.category || "residential"
  const requestedQty = Math.max(1, order.quantity || 1)
  const unitPrice = Math.round((order.price / requestedQty) * 100) / 100

  const candidates = await findAvailableProxies(db, order.country, order.userId, category, requestedQty)
  const allocatedPurchases: ProxyPurchase[] = []

  for (const candidate of candidates) {
    const lockedProxy = await db.collection<Proxy>("proxies").findOneAndUpdate(
      {
        _id: candidate._id,
        isActive: true,
        expiresAt: { $gt: new Date() },
        $expr: { $lt: ["$currentUsage", "$maxUsage"] },
      },
      { $inc: { currentUsage: 1 } },
      { returnDocument: "after" }
    )

    if (lockedProxy) {
      if (lockedProxy.currentUsage >= lockedProxy.maxUsage) {
        await db.collection<Proxy>("proxies").updateOne(
          { _id: lockedProxy._id },
          { $set: { isActive: false, status: "sold" } }
        )
      }

      const uniqueCode = await generateUnique4DigitCode(db)
      const purchase: ProxyPurchase = {
        _id: new ObjectId(),
        userId: order.userId,
        proxyId: lockedProxy._id,
        orderId: order._id,
        proxy: {
          ip: lockedProxy.ip,
          port: lockedProxy.port,
          username: lockedProxy.username,
          password: lockedProxy.password,
          country: lockedProxy.country,
          countryCode: lockedProxy.countryCode,
          category: lockedProxy.category || category,
          city: lockedProxy.city,
          state: lockedProxy.state,
          protocol: lockedProxy.protocol || "http",
        },
        expiresAt: lockedProxy.expiresAt,
        purchasedAt: new Date(),
        uniqueCode,
      }

      await db.collection<ProxyPurchase>("purchases").insertOne(purchase)
      allocatedPurchases.push(purchase)
    }
  }

  const allocatedCount = allocatedPurchases.length
  const unfulfilledCount = requestedQty - allocatedCount
  const refundedAmount = unfulfilledCount > 0 ? Math.round(unfulfilledCount * unitPrice) : 0

  if (refundedAmount > 0) {
    // Auto-refund unfulfilled portion straight to user wallet
    const userDoc = await db.collection("users").findOne({ _id: order.userId })
    const balanceBefore = userDoc?.balance || 0
    const balanceAfter = balanceBefore + refundedAmount

    await db.collection("users").updateOne({ _id: order.userId }, { $inc: { balance: refundedAmount } })

    const refundLedger: WalletLedger = {
      _id: new ObjectId(),
      userId: order.userId,
      amount: refundedAmount,
      type: "refund",
      reference: `REFUND-ORD-${order._id.toString().substring(18).toUpperCase()}`,
      balanceBefore,
      balanceAfter,
      createdAt: new Date(),
    }
    await db.collection<WalletLedger>("wallet_ledgers").insertOne(refundLedger)
  }

  const finalStatus = allocatedCount > 0 ? "paid" : "failed"
  const failureReason =
    allocatedCount === 0
      ? `Stock depleted during payment; KES ${refundedAmount} automatically refunded to wallet`
      : unfulfilledCount > 0
        ? `Partial fulfillment (${allocatedCount}/${requestedQty}); KES ${refundedAmount} refunded to wallet`
        : undefined

  await db.collection<Order>("orders").updateOne(
    { _id: order._id },
    {
      $set: {
        status: finalStatus,
        ...(failureReason ? { failureReason } : {}),
        ...(receiptNumber ? { mpesaReceiptNumber: receiptNumber } : {}),
        paidAt: new Date(),
      },
    }
  )

  const categoryLabel =
    category === "static_isp"
      ? "Static ISP"
      : category === "fb_marketplace"
        ? "FB Marketplace"
        : "Premium Residential"

  // Create customer notification
  if (allocatedCount === requestedQty) {
    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId: order.userId,
      title: "Proxy Order Fulfilled",
      message: `${allocatedCount} ${categoryLabel} proxy(s) for ${order.country} activated and ready in your dashboard.`,
      type: "success",
      read: false,
      createdAt: new Date(),
    })
  } else if (allocatedCount > 0) {
    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId: order.userId,
      title: "Partial Order Fulfillment & Wallet Refund",
      message: `${allocatedCount} of ${requestedQty} proxy(s) delivered. KES ${refundedAmount.toLocaleString()} for the remaining ${unfulfilledCount} proxy(s) was credited to your wallet.`,
      type: "warning",
      read: false,
      createdAt: new Date(),
    })
  } else {
    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId: order.userId,
      title: "Stock Out — Automatic Wallet Credit",
      message: `Your payment of KES ${refundedAmount.toLocaleString()} was received, but ${order.country} proxies sold out. Full KES ${refundedAmount.toLocaleString()} has been credited to your Bambi Proxy wallet.`,
      type: "warning",
      read: false,
      createdAt: new Date(),
    })
  }

  // Async Telegram alerts
  sendTelegramAlert(
    `✅ <b>Bambi Proxy — ORDER PAYMENT PROCESSED</b>\n\n` +
      `<b>Country:</b> ${order.country} (${categoryLabel})\n` +
      `<b>Quantity:</b> ${allocatedCount}/${requestedQty}\n` +
      `<b>Amount:</b> KES ${order.price.toLocaleString()}\n` +
      `<b>Receipt:</b> ${receiptNumber || "Wallet/Auto"}\n` +
      (refundedAmount > 0 ? `<b>Auto-Refunded to Wallet:</b> KES ${refundedAmount}\n` : "")
  ).catch(() => {})

  checkAndNotifyLowStock(order.country, category).catch(() => {})

  return { allocatedCount, refundedAmount }
}

