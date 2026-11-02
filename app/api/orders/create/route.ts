import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateUnique4DigitCode } from "@/lib/mongodb"
import { requireAuth, type User } from "@/lib/auth"
import type { Order, Pricing, Proxy, ProxyPurchase, ProxyCategory, WalletLedger } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"
import { findAvailableProxies, buildCategoryFilter } from "@/lib/fulfillment"
import { sendTelegramAlert, checkAndNotifyLowStock } from "@/lib/telegram"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const body = await request.json()
    const {
      country,
      duration = "daily",
      phoneNumber,
      paymentMethod,
      category = "residential",
      quantity: rawQty = 1,
      excludeUsed = true,
    } = body

    const quantity = Math.max(1, Math.min(50, Math.floor(Number(rawQty) || 1)))

    if (!country) {
      return NextResponse.json({ error: "Country is required" }, { status: 400 })
    }

    if (paymentMethod === "mpesa" && !phoneNumber) {
      return NextResponse.json({ error: "Phone number required for M-Pesa payment" }, { status: 400 })
    }

    const db = await getDb()
    const safeCategory: ProxyCategory = normalizeProxyCategory(category)
    const categoryFilter = buildCategoryFilter(safeCategory)

    const cleanCountry = (country || "").trim()
    const countryQuery = {
      $or: [
        { country: cleanCountry },
        { country: { $regex: new RegExp(`^${cleanCountry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
      ],
    }

    // Server-side pricing lookup
    const pricing = await db.collection<Pricing>("pricing").findOne({
      ...countryQuery,
      isEnabled: { $ne: false },
      ...categoryFilter,
    } as any)

    if (!pricing) {
      return NextResponse.json({ error: "Selected country is not available for this category" }, { status: 400 })
    }

    const unitPrice = pricing.daily || pricing.priceKES || 0
    if (unitPrice <= 0) {
      return NextResponse.json({ error: "Invalid product pricing configuration" }, { status: 400 })
    }

    const totalPrice = unitPrice * quantity

    // Verify sufficient stock for requested quantity
    const availableProxies = await findAvailableProxies(
      db,
      country,
      user._id,
      safeCategory,
      quantity,
      excludeUsed !== false
    )

    if (availableProxies.length < quantity) {
      return NextResponse.json(
        {
          error:
            availableProxies.length === 0
              ? `No unused ${
                  safeCategory === "static_isp"
                    ? "Static ISP"
                    : safeCategory === "fb_marketplace"
                    ? "Facebook Marketplace Residential"
                    : "Premium Residential"
                } proxies available for ${country}.`
              : `Only ${availableProxies.length} proxy(s) currently available in stock for ${country}. Please reduce quantity.`,
        },
        { status: 400 }
      )
    }

    // Handle Wallet Balance Payment
    if (paymentMethod === "balance") {
      const userFull = await db.collection<User>("users").findOne({ _id: user._id })

      if (!userFull || (userFull.balance || 0) < totalPrice) {
        return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 400 })
      }

      // Deduct balance atomically with conditional check
      const deductRes = await db.collection<User>("users").updateOne(
        { _id: user._id, balance: { $gte: totalPrice } },
        { $inc: { balance: -totalPrice } }
      )

      if (deductRes.modifiedCount === 0) {
        return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 400 })
      }

      const orderId = new ObjectId()
      const allocatedPurchases: ProxyPurchase[] = []

      for (const candidate of availableProxies) {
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
            userId: user._id,
            proxyId: lockedProxy._id,
            orderId,
            proxy: {
              ip: lockedProxy.ip,
              port: lockedProxy.port,
              username: lockedProxy.username,
              password: lockedProxy.password,
              country: lockedProxy.country,
              countryCode: lockedProxy.countryCode,
              category: lockedProxy.category || safeCategory,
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

      if (allocatedPurchases.length === 0) {
        // Complete race rollback
        await db.collection<User>("users").updateOne({ _id: user._id }, { $inc: { balance: totalPrice } })
        return NextResponse.json({ error: "Proxies were claimed concurrently. Balance not charged." }, { status: 400 })
      }

      // If partial lock race happened, refund the difference
      const unallocated = quantity - allocatedPurchases.length
      const actualCharged = allocatedPurchases.length * unitPrice
      if (unallocated > 0) {
        await db.collection<User>("users").updateOne(
          { _id: user._id },
          { $inc: { balance: unallocated * unitPrice } }
        )
      }

      const order: Order = {
        _id: orderId,
        userId: user._id,
        country,
        category: safeCategory,
        duration: safeCategory === "static_isp" ? "term" : duration,
        quantity: allocatedPurchases.length,
        price: actualCharged,
        currency: "KES",
        paymentMethod: "balance",
        status: "paid",
        createdAt: new Date(),
        paidAt: new Date(),
      }

      await db.collection<Order>("orders").insertOne(order)

      // Record double-entry ledger entry for balance audit
      const balanceBefore = userFull.balance || 0
      const balanceAfter = balanceBefore - actualCharged
      await db.collection<WalletLedger>("wallet_ledgers").insertOne({
        _id: new ObjectId(),
        userId: user._id,
        amount: -actualCharged,
        type: "purchase",
        reference: `ORD-${order._id.toString().substring(18).toUpperCase()}`,
        balanceBefore,
        balanceAfter,
        createdAt: new Date(),
      })

      // In-app notification
      const codes = allocatedPurchases.map((p) => `#${p.uniqueCode}`).join(", ")
      await db.collection("notifications").insertOne({
        _id: new ObjectId(),
        userId: user._id,
        title: "Proxy Order Activated",
        message: `${allocatedPurchases.length} ${safeCategory === "static_isp" ? "Static ISP" : "Residential"} proxy(s) for ${country} delivered (${codes}).`,
        type: "success",
        read: false,
        createdAt: new Date(),
      })

      sendTelegramAlert(
        `🛒 <b>Bambi Proxy — WALLET ORDER COMPLETED</b>\n\n` +
          `<b>Customer:</b> ${user.email}\n` +
          `<b>Product:</b> ${safeCategory === "static_isp" ? "Static ISP" : "Residential"} (${country})\n` +
          `<b>Quantity:</b> ${allocatedPurchases.length}\n` +
          `<b>Total:</b> KES ${actualCharged.toLocaleString()}`
      ).catch(() => {})

      checkAndNotifyLowStock(country, safeCategory).catch(() => {})

      return NextResponse.json({
        success: true,
        paid: true,
        order: {
          id: order._id.toString(),
          price: actualCharged,
          quantity: allocatedPurchases.length,
          country,
          category: safeCategory,
          duration: order.duration,
          expiresAt: allocatedPurchases[0].expiresAt.toISOString(),
          uniqueCode: allocatedPurchases[0].uniqueCode,
        },
      })
    }

    // M-Pesa pending order creation
    const order: Order = {
      _id: new ObjectId(),
      userId: user._id,
      country,
      category: safeCategory,
      duration: safeCategory === "static_isp" ? "term" : duration,
      quantity,
      price: totalPrice,
      currency: "KES",
      phoneNumber,
      paymentMethod: "mpesa",
      status: "pending",
      createdAt: new Date(),
      targetProxyId: availableProxies[0]._id,
    }

    await db.collection<Order>("orders").insertOne(order)

    return NextResponse.json({
      success: true,
      paid: false,
      order: {
        id: order._id.toString(),
        price: totalPrice,
        quantity,
        country,
        category: safeCategory,
        duration: order.duration,
        expiresAt: availableProxies[0].expiresAt.toISOString(),
      },
    })
  } catch (error: any) {
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message?.includes("vercel resources exceeded")
    ) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Order creation error:", error)
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
  }
}
