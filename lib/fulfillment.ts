import { ObjectId, type Db } from "mongodb"
import { generateUnique4DigitCode } from "./mongodb"
import type { Order, Proxy, ProxyCategory, ProxyPurchase, WalletLedger } from "./types"
import { sendTelegramAlert, checkAndNotifyLowStock } from "./telegram"

export function buildCategoryFilter(category: ProxyCategory = "residential"): any {
  if (category === "static_isp") {
    return {
      $or: [
        { category: "static_isp" },
        { category: "static-isp" },
        { category: "static" },
        { category: { $regex: /^static/i } },
      ],
    }
  }
  if (category === "fb_marketplace") {
    return {
      $or: [
        { category: "fb_marketplace" },
        { category: "fb-marketplace" },
        { category: "fb" },
        { category: { $regex: /marketplace|facebook/i } },
      ],
    }
  }
  return {
    $or: [
      { category: "residential" },
      { category: "residential_proxies" },
      { category: { $regex: /^residential/i } },
    ],
  }
}

export async function findAvailableProxies(
  db: Db,
  country: string,
  userId: ObjectId,
  category: ProxyCategory = "residential",
  quantity: number = 1,
  excludeUsed: boolean = true,
  minValidityDays: number = 0
): Promise<Proxy[]> {
  const cleanCountry = (country || "").trim()
  const countryQuery = cleanCountry
    ? {
      $or: [
        { country: cleanCountry },
        { country: { $regex: new RegExp(`^${cleanCountry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
      ],
    }
    : {}

  // 1. Fetch user's previous purchases to ensure anti-duplicate enforcement
  let purchasedProxyIds: ObjectId[] = []
  const purchasedEndpointKeys = new Set<string>()

  if (userId && excludeUsed) {
    const userPurchases = await db
      .collection<ProxyPurchase>("purchases")
      .find({ userId })
      .toArray()

    purchasedProxyIds = userPurchases.map((p) => p.proxyId).filter(Boolean) as ObjectId[]
    for (const p of userPurchases) {
      if (p.proxy?.ip && p.proxy?.port) {
        purchasedEndpointKeys.add(`${p.proxy.ip.trim()}:${p.proxy.port}`)
      }
    }
  }

  const categoryFilter = buildCategoryFilter(category)
  const now = new Date()

  // Calculate required expiration threshold based on package validity:
  // For <= 1 day (e.g. 24 hours access): require at least 12 hours remaining so an active daily proxy can be bought
  // For > 1 day (e.g. 7 days): require at least 6.5 days remaining
  // For 30 days: require at least 29 days remaining
  // If minValidityDays is 0: default buffer of 6 hours
  const requiredMs =
    minValidityDays > 1
      ? (minValidityDays - 0.5) * 24 * 60 * 60 * 1000
      : minValidityDays === 1
      ? 12 * 60 * 60 * 1000
      : 6 * 60 * 60 * 1000

  const minExpiry = new Date(now.getTime() + requiredMs)

  // Exclusion filter: proxy ID must not be previously purchased by this user
  const exclusionFilter: any = purchasedProxyIds.length > 0
    ? { _id: { $nin: purchasedProxyIds } }
    : {}

  // Helper to filter out any candidate proxy matching a previously purchased endpoint (ip:port)
  // and ensuring uniqueness within the returned batch
  const filterUnusedCandidates = (candidates: Proxy[], alreadySelected: Proxy[]): Proxy[] => {
    const selectedKeys = new Set(alreadySelected.map((p) => `${p.ip.trim()}:${p.port}`))
    const result: Proxy[] = []

    for (const cand of candidates) {
      if (!cand.ip || !cand.port) continue
      const key = `${cand.ip.trim()}:${cand.port}`

      // Check if user already purchased this exact proxy endpoint before
      if (excludeUsed && purchasedEndpointKeys.has(key)) {
        continue
      }
      // Check if already selected in the current batch
      if (selectedKeys.has(key)) {
        continue
      }

      selectedKeys.add(key)
      result.push(cand)
      if (alreadySelected.length + result.length >= quantity) {
        break
      }
    }

    return result
  }

  const isMultiUser = category === "fb_marketplace"

  // For residential & static_isp:
  // Strictly individual/private (1 user only).
  // Must have currentUsage === 0, null, or undefined, and status !== "sold".
  // For fb_marketplace:
  // Multi-user shared pool up to maxUsage set by admin.
  const usageQuery: any = isMultiUser
    ? {
        $expr: {
          $lt: [
            { $ifNull: ["$currentUsage", 0] },
            { $ifNull: ["$maxUsage", 5] },
          ],
        },
      }
    : {
        $or: [
          { currentUsage: 0 },
          { currentUsage: { $exists: false } },
          { currentUsage: null },
        ],
      }

  const buildBaseAndClauses = (expiryThreshold: Date): any[] => {
    const clauses: any[] = [
      { isActive: true },
      { status: { $nin: ["expired", "dead", "disabled", "sold"] } },
      { expiresAt: { $gt: expiryThreshold } },
      categoryFilter,
      usageQuery,
    ]

    // Strict plan duration isolation:
    // Daily users get daily proxies only; weekly users get weekly proxies only; monthly users get monthly only.
    if (minValidityDays === 1) {
      clauses.push({
        $and: [
          { planDuration: { $nin: ["weekly", "monthly", "six_months"] } },
          {
            $or: [
              { planDuration: "daily" },
              { validityDays: 1 },
              { planDuration: { $exists: false } },
              { planDuration: null },
            ],
          },
        ],
      })
    } else if (minValidityDays === 7) {
      clauses.push({
        $and: [
          { planDuration: { $nin: ["daily", "monthly", "six_months"] } },
          {
            $or: [
              { planDuration: "weekly" },
              { validityDays: 7 },
              { planDuration: { $exists: false } },
              { planDuration: null },
            ],
          },
        ],
      })
    } else if (minValidityDays === 30) {
      clauses.push({
        $and: [
          { planDuration: { $nin: ["daily", "weekly", "six_months"] } },
          {
            $or: [
              { planDuration: "monthly" },
              { validityDays: 30 },
              { planDuration: { $exists: false } },
              { planDuration: null },
            ],
          },
        ],
      })
    } else if (minValidityDays >= 180) {
      clauses.push({
        $and: [
          { planDuration: { $nin: ["daily", "weekly"] } },
          {
            $or: [
              { planDuration: "six_months" },
              { validityDays: { $gte: 180 } },
              { planDuration: { $exists: false } },
              { planDuration: null },
            ],
          },
        ],
      })
    }

    if (cleanCountry) {
      clauses.push({
        $or: [
          { country: cleanCountry },
          { country: { $regex: new RegExp(`^${cleanCountry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
        ],
      })
    }

    return clauses
  }

  // Primary search: proxies meeting the full validity threshold
  const primaryPool = await db
    .collection<Proxy>("proxies")
    .find({
      $and: [
        ...buildBaseAndClauses(minExpiry),
        ...(exclusionFilter._id ? [exclusionFilter] : []),
      ],
    } as any)
    .sort({ expiresAt: -1 })
    .limit(quantity * 4 + 20)
    .toArray()

  const selectedPrimary = filterUnusedCandidates(primaryPool, [])

  if (selectedPrimary.length >= quantity) {
    return selectedPrimary.slice(0, quantity)
  }

  // If specific validity period was requested (>0), DO NOT fall back to proxies that expire too soon!
  // It must only fulfill if duration requirement is genuinely met.
  if (minValidityDays > 0) {
    return selectedPrimary
  }

  // Fallback only if no specific duration was requested (minValidityDays === 0): search unexpired valid proxies (> now)
  const pickedIds = [...purchasedProxyIds, ...selectedPrimary.map((p) => p._id)]
  const fallbackCandidatePool = await db
    .collection<Proxy>("proxies")
    .find({
      $and: [
        ...buildBaseAndClauses(now),
        ...(pickedIds.length > 0 ? [{ _id: { $nin: pickedIds } }] : []),
      ],
    } as any)
    .sort({ expiresAt: -1 })
    .limit(quantity * 4 + 20)
    .toArray()

  const selectedExtra = filterUnusedCandidates(fallbackCandidatePool, selectedPrimary)
  const finalProxies = [...selectedPrimary, ...selectedExtra]

  return finalProxies.slice(0, quantity)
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

  const cleanOrderCountry = (order.country || "").trim()
  const isGenericPackageTag =
    !cleanOrderCountry ||
    cleanOrderCountry.startsWith("PACKAGE") ||
    cleanOrderCountry.toLowerCase().startsWith("package ")
  const targetCountry = isGenericPackageTag ? "" : cleanOrderCountry

  let orderValidityDays = 0
  if (order.duration) {
    const dur = order.duration.toLowerCase()
    if (dur.includes("24 hour") || dur.includes("daily") || dur.includes("1 day")) {
      orderValidityDays = 1
    } else if (dur.includes("7 day") || dur.includes("weekly")) {
      orderValidityDays = 7
    } else if (dur.includes("30 day") || dur.includes("monthly")) {
      orderValidityDays = 30
    } else if (dur.includes("180 day")) {
      orderValidityDays = 180
    }
  }

  const candidates = await findAvailableProxies(
    db,
    targetCountry,
    order.userId,
    category,
    requestedQty,
    true,
    orderValidityDays
  )
  const allocatedPurchases: ProxyPurchase[] = []

  // Compute calculated duration expiration if specified in the order
  const now = new Date()
  let computedDurationExpiry: Date | null = null
  if (order.duration) {
    const dur = order.duration.toLowerCase()
    if (dur.includes("24 hour") || dur.includes("daily") || dur.includes("1 day")) {
      computedDurationExpiry = new Date(now.getTime() + 24 * 60 * 60 * 1000)
    } else if (dur.includes("7 day") || dur.includes("weekly")) {
      computedDurationExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    } else if (dur.includes("30 day") || dur.includes("monthly")) {
      computedDurationExpiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    }
  }

  for (const candidate of candidates) {
    const isCandidateMultiUser = (candidate.category || category) === "fb_marketplace"
    let lockedProxy: Proxy | null = null

    if (isCandidateMultiUser) {
      // Shared pool for Facebook Marketplace up to admin configured maxUsage
      lockedProxy = await db.collection<Proxy>("proxies").findOneAndUpdate(
        {
          _id: candidate._id,
          isActive: true,
          status: { $nin: ["expired", "dead", "disabled", "sold"] },
          expiresAt: { $gt: new Date() },
          $expr: {
            $lt: [
              { $ifNull: ["$currentUsage", 0] },
              { $ifNull: ["$maxUsage", 5] },
            ],
          },
        } as any,
        { $inc: { currentUsage: 1 } },
        { returnDocument: "after" }
      )

      if (lockedProxy && (lockedProxy.currentUsage || 0) >= (lockedProxy.maxUsage || 1)) {
        await db.collection<Proxy>("proxies").updateOne(
          { _id: lockedProxy._id },
          { $set: { isActive: false, status: "sold" } }
        )
      }
    } else {
      // 100% PRIVATE & DEDICATED for Residential and Static ISP:
      // Strictly individual / 1 user only. When purchased, immediately turn off active status
      // and permanently mark status as "sold" so it can never be sold again to any other user.
      lockedProxy = await db.collection<Proxy>("proxies").findOneAndUpdate(
        {
          _id: candidate._id,
          isActive: true,
          status: { $nin: ["expired", "dead", "disabled", "sold"] },
          expiresAt: { $gt: new Date() },
          $or: [
            { currentUsage: 0 },
            { currentUsage: { $exists: false } },
            { currentUsage: null },
          ],
        } as any,
        {
          $set: {
            isActive: false,
            status: "sold",
            currentUsage: 1,
            maxUsage: 1,
          },
        },
        { returnDocument: "after" }
      )
    }

    if (lockedProxy) {
      const uniqueCode = await generateUnique4DigitCode(db)
      const purchaseExpiresAt = computedDurationExpiry || lockedProxy.expiresAt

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
        expiresAt: purchaseExpiresAt,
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
        paidAt: new Date(),
        ...(receiptNumber ? { mpesaReceiptNumber: receiptNumber } : {}),
      },
    }
  )

  if (allocatedCount > 0) {
    const codes = allocatedPurchases.map((p) => `#${p.uniqueCode}`).join(", ")
    await db.collection("notifications").insertOne({
      _id: new ObjectId(),
      userId: order.userId,
      title: "Proxy Order Activated",
      message: `${allocatedCount} ${category === "static_isp" ? "Static ISP" : "Residential"} proxy(s) for ${order.country} delivered (${codes}).`,
      type: "success",
      read: false,
      createdAt: new Date(),
    })

    const userDoc = await db.collection("users").findOne({ _id: order.userId })
    sendTelegramAlert(
      `🛒 <b>Bambi Proxy — M-PESA ORDER FULFILLED</b>\n\n` +
      `<b>Customer:</b> ${userDoc?.email || "Unknown"}\n` +
      `<b>Product:</b> ${category === "static_isp" ? "Static ISP" : "Residential"} (${order.country})\n` +
      `<b>Quantity:</b> ${allocatedCount}\n` +
      `<b>Receipt:</b> ${receiptNumber || "N/A"}`
    ).catch(() => { })

    checkAndNotifyLowStock(order.country, category).catch(() => { })
  }

  return { allocatedCount, refundedAmount }
}
