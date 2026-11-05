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

export function buildCountryFilter(country: string): any {
  const clean = (country || "").trim()
  if (!clean) return {}
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return {
    $or: [
      { country: clean },
      { country: { $regex: new RegExp(`^${escaped}$`, "i") } },
      { countryCode: clean.toUpperCase() },
      { countryCode: { $regex: new RegExp(`^${escaped}$`, "i") } },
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
  const now = new Date()

  // Active proxies must be alive and unexpired in the DB (> now + 2 minutes safety buffer)
  const expiryThreshold = new Date(now.getTime() + 2 * 60 * 1000)

  // 1. Fetch user's previous purchases:
  // - activePurchasedEndpoints: endpoints user CURRENTLY has unexpired. User CANNOT buy the same proxy while active!
  // - historicalPurchasedEndpoints: endpoints user previously bought (expired). Prefer fresh ones first.
  let activePurchasedProxyIds: ObjectId[] = []
  const activePurchasedEndpoints = new Set<string>()
  const historicalPurchasedEndpoints = new Set<string>()

  if (userId && excludeUsed) {
    const userPurchases = await db
      .collection<ProxyPurchase>("purchases")
      .find({ userId })
      .toArray()

    const nowTime = now.getTime()
    for (const p of userPurchases) {
      const pExp = p.expiresAt instanceof Date ? p.expiresAt.getTime() : new Date(p.expiresAt).getTime()
      if (pExp > nowTime) {
        if (p.proxyId) activePurchasedProxyIds.push(p.proxyId)
        if (p.proxy?.ip && p.proxy?.port) {
          activePurchasedEndpoints.add(`${p.proxy.ip.trim()}:${p.proxy.port}`)
        }
      }
      if (p.proxy?.ip && p.proxy?.port) {
        historicalPurchasedEndpoints.add(`${p.proxy.ip.trim()}:${p.proxy.port}`)
      }
    }
  }

  const categoryFilter = buildCategoryFilter(category)
  const isMultiUser = category === "fb_marketplace"

  // For multi-user shared pool (FB Marketplace): currentUsage < maxUsage (default maxUsage is 5)
  // For dedicated (Residential, Static ISP): currentUsage === 0 or null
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

  // Plan duration clause
  let planDurationClause: any = null
  if (minValidityDays === 1) {
    planDurationClause = {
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
    }
  } else if (minValidityDays === 7) {
    planDurationClause = {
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
    }
  } else if (minValidityDays === 30) {
    planDurationClause = {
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
    }
  } else if (minValidityDays >= 180) {
    planDurationClause = {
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
    }
  }

  const andClauses: any[] = [
    { isActive: true },
    { status: { $nin: ["expired", "dead", "disabled", "sold"] } },
    { expiresAt: { $gt: expiryThreshold } },
    categoryFilter,
    usageQuery,
  ]

  if (planDurationClause) {
    andClauses.push(planDurationClause)
  }

  if (cleanCountry) {
    andClauses.push(buildCountryFilter(cleanCountry))
  }

  // Query database for all candidate proxies
  const rawCandidates = await db
    .collection<Proxy>("proxies")
    .find({ $and: andClauses } as any)
    .toArray()

  // Strict exact country post-filter: ensure 100% exact country match
  const candidates = rawCandidates.filter((p) => {
    if (!cleanCountry) return true
    if (!p.country) return false
    const pCountry = p.country.trim().toLowerCase()
    const pCode = (p.countryCode || "").trim().toLowerCase()
    const target = cleanCountry.toLowerCase()
    return pCountry === target || pCode === target
  })

  // Prioritize candidate proxies so that a proxy is purchased until its maximum usage is reached
  // before moving to the next proxy:
  // 1. Proxies currently being filled (currentUsage > 0 and currentUsage < maxUsage) come first,
  //    sorted by highest usage (or earliest createdAt) so it reaches maxUsage first!
  // 2. Fresh proxies (currentUsage === 0) come next, sorted by earliest createdAt.
  candidates.sort((a, b) => {
    const aUsage = a.currentUsage || 0
    const bUsage = b.currentUsage || 0

    if (aUsage > 0 && bUsage > 0) {
      if (bUsage !== aUsage) return bUsage - aUsage
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    }
    if (aUsage > 0 && bUsage === 0) return -1
    if (bUsage > 0 && aUsage === 0) return 1

    return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  })

  const selected: Proxy[] = []
  const selectedKeys = new Set<string>()

  // Pass 1: Select proxies this user has NEVER purchased before (and does not actively hold)
  for (const cand of candidates) {
    if (!cand.ip || !cand.port) continue
    const key = `${cand.ip.trim()}:${cand.port}`
    if (selectedKeys.has(key)) continue
    // Never select if user already actively owns this proxy right now
    if (activePurchasedEndpoints.has(key)) continue
    // Prefer proxies user hasn't historically purchased
    if (excludeUsed && historicalPurchasedEndpoints.has(key)) continue

    selectedKeys.add(key)
    selected.push(cand)
    if (selected.length >= quantity) break
  }

  // Pass 2: If quantity is still needed, allow proxies that the user historically purchased
  // whose previous purchase has now expired (allowed because old subscription ended),
  // but NEVER select a proxy the user actively holds right now.
  if (selected.length < quantity) {
    for (const cand of candidates) {
      if (!cand.ip || !cand.port) continue
      const key = `${cand.ip.trim()}:${cand.port}`
      if (selectedKeys.has(key)) continue
      if (activePurchasedEndpoints.has(key)) continue

      selectedKeys.add(key)
      selected.push(cand)
      if (selected.length >= quantity) break
    }
  }

  return selected.slice(0, quantity)
}

/**
 * Atomically locks and allocates a proxy for a buyer.
 * For FB Marketplace (shared pool): increments currentUsage. Once currentUsage >= maxUsage,
 * automatically turns off isActive (false) and sets status to "sold" so it is unavailable for new buyers.
 * For Residential & Static ISP: 1 user only! Immediately turns off isActive (false) and marks status "sold".
 */
export async function lockAndAllocateProxy(
  db: Db,
  candidate: Proxy,
  category: ProxyCategory
): Promise<Proxy | null> {
  const isMultiUser = (candidate.category || category) === "fb_marketplace"

  if (isMultiUser) {
    const effectiveMax = candidate.maxUsage || 5
    const locked = await db.collection<Proxy>("proxies").findOneAndUpdate(
      {
        _id: candidate._id,
        isActive: true,
        status: { $nin: ["expired", "dead", "disabled", "sold"] },
        expiresAt: { $gt: new Date() },
        $expr: {
          $lt: [
            { $ifNull: ["$currentUsage", 0] },
            effectiveMax,
          ],
        },
      } as any,
      { $inc: { currentUsage: 1 } },
      { returnDocument: "after" }
    )

    if (locked) {
      const updatedUsage = locked.currentUsage || 0
      if (updatedUsage >= effectiveMax) {
        // Fully purchased! Turn off active status and mark sold
        await db.collection<Proxy>("proxies").updateOne(
          { _id: locked._id },
          { $set: { isActive: false, status: "sold" } }
        )
        locked.isActive = false
        locked.status = "sold"
      }
    }
    return locked
  } else {
    // 100% PRIVATE & DEDICATED for Residential and Static ISP:
    // Strictly 1 user only! Turn off active status immediately and mark sold
    const locked = await db.collection<Proxy>("proxies").findOneAndUpdate(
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
    return locked
  }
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
    const lockedProxy = await lockAndAllocateProxy(db, candidate, category)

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
