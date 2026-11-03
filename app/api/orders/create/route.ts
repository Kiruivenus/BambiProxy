import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateUnique4DigitCode } from "@/lib/mongodb"
import { requireAuth, type User } from "@/lib/auth"
import type { Order, Pricing, Proxy, ProxyPurchase, ProxyCategory, WalletLedger } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"
import { findAvailableProxies, buildCategoryFilter, fulfillPaidProxyOrder } from "@/lib/fulfillment"
import { sendTelegramAlert, checkAndNotifyLowStock } from "@/lib/telegram"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const body = await request.json()
    const {
      packageId,
      country,
      duration = "daily",
      phoneNumber,
      paymentMethod,
      category = "residential",
      quantity: rawQty = 1,
      excludeUsed = true,
    } = body

    const safeCategory: ProxyCategory = normalizeProxyCategory(category)
    const db = await getDb()

    // -------------------------------------------------------------
    // PACKAGE ORDER FLOW (For Residential IPs or Static ISP GBs)
    // -------------------------------------------------------------
    if (packageId) {
      if (paymentMethod === "mpesa" && !phoneNumber) {
        return NextResponse.json({ error: "Phone number required for M-Pesa payment" }, { status: 400 })
      }

      const settings = await getPlatformSettings()
      const rate = settings.kesToUsdRate || 130

      let pkg: ProxyPackage | null = null
      if (ObjectId.isValid(packageId)) {
        pkg = await db.collection<ProxyPackage>("proxy_packages").findOne({ _id: new ObjectId(packageId) as any })
      }
      if (!pkg) {
        pkg = await db.collection<ProxyPackage>("proxy_packages").findOne({ packageId })
      }
      if (!pkg) {
        const fallback = [
          ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
          ...DEFAULT_STATIC_ISP_GB_PACKAGES,
          ...DEFAULT_FB_MARKETPLACE_PACKAGES,
        ]
        pkg = fallback.find((p) => p.packageId === packageId) || null
      }

      if (!pkg) {
        return NextResponse.json({ error: "Selected package is no longer available" }, { status: 400 })
      }

      const totalPrice = pkg.totalKes || Math.round(pkg.totalUsd * rate)
      const packageDisplayName =
        pkg.category === "fb_marketplace"
          ? `${pkg.title} (Facebook Marketplace)`
          : `${pkg.title} (${safeCategory === "static_isp" ? "Static ISP" : "Residential"} Package)`
      const totalUnits = (pkg.amount || 0) + (pkg.bonusAmount || 0)
      const durationLabel =
        pkg.category === "fb_marketplace"
          ? pkg.validityDays === 1
            ? "24 Hours (Daily)"
            : `${pkg.validityDays} Days`
          : pkg.validityDays
          ? `${pkg.validityDays} Days`
          : "180 Days"

      const cleanCountry = (country || "").trim()
      if (!cleanCountry) {
        return NextResponse.json({ error: "Please select a proxy location / country" }, { status: 400 })
      }

      // Check available stock in chosen country BEFORE charging or creating order
      // For residential: pkg.unitType === "ips" -> require totalUnits
      // For static_isp: pkg.unitType === "gb" -> require at least 1 dedicated static ISP endpoint
      // For fb_marketplace: require 1 proxy
      const requiredQty = pkg.unitType === "gb" ? 1 : Math.max(1, totalUnits)

      const availableProxies = await findAvailableProxies(
        db,
        cleanCountry,
        user._id,
        safeCategory,
        requiredQty,
        excludeUsed !== false,
        pkg.validityDays || 0
      )

      const categoryName =
        safeCategory === "static_isp"
          ? "Static ISP"
          : safeCategory === "fb_marketplace"
          ? "Facebook Marketplace"
          : "Premium Residential"

      if (availableProxies.length === 0) {
        return NextResponse.json(
          { error: `No active ${categoryName} proxies currently available in ${cleanCountry}. Please select another location.` },
          { status: 400 }
        )
      }

      if (availableProxies.length < requiredQty) {
        return NextResponse.json(
          {
            error: `Only ${availableProxies.length} ${categoryName} proxy(s) currently available in ${cleanCountry} (Package requires ${requiredQty}). Please choose another location.`,
          },
          { status: 400 }
        )
      }

      // Wallet payment for package
      if (paymentMethod === "balance") {
        const userFull = await db.collection<User>("users").findOne({ _id: user._id })

        if (!userFull || (userFull.balance || 0) < totalPrice) {
          return NextResponse.json({ error: "Insufficient wallet balance. Please top up your wallet." }, { status: 400 })
        }

        const deductRes = await db.collection<User>("users").updateOne(
          { _id: user._id, balance: { $gte: totalPrice } },
          { $inc: { balance: -totalPrice } }
        )

        if (deductRes.modifiedCount === 0) {
          return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 400 })
        }

        const orderId = new ObjectId()
        const allocatedPurchases: ProxyPurchase[] = []
        const now = new Date()
        let computedDurationExpiry: Date | null = null
        if (pkg.validityDays) {
          computedDurationExpiry = new Date(now.getTime() + pkg.validityDays * 24 * 60 * 60 * 1000)
        }

        for (const candidate of availableProxies.slice(0, requiredQty)) {
          const isCandidateMultiUser = (candidate.category || safeCategory) === "fb_marketplace"
          let lockedProxy: Proxy | null = null

          if (isCandidateMultiUser) {
            // Multi-user shared pool for Facebook Marketplace up to maxUsage set by admin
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
            // Strictly 1 user only! When purchased, turn off active status immediately
            // and mark status "sold" so it can never be sold again to any other user.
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
              userId: user._id,
              proxyId: lockedProxy._id,
              orderId,
              proxy: {
                ip: lockedProxy.ip,
                port: lockedProxy.port,
                username: lockedProxy.username,
                password: lockedProxy.password,
                country: lockedProxy.country || cleanCountry,
                countryCode: lockedProxy.countryCode,
                category: lockedProxy.category || safeCategory,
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

        if (allocatedPurchases.length === 0) {
          // Race rollback
          await db.collection<User>("users").updateOne(
            { _id: user._id },
            { $inc: { balance: totalPrice } }
          )
          return NextResponse.json(
            { error: "Proxies in this location were claimed concurrently by another order. Your wallet balance was refunded. Please select another location." },
            { status: 400 }
          )
        }

        // Handle partial allocation if race occurred
        const unallocated = requiredQty - allocatedPurchases.length
        let actualCharged = totalPrice
        if (unallocated > 0) {
          const unitRefund = Math.round((totalPrice / requiredQty) * unallocated)
          actualCharged = totalPrice - unitRefund
          if (unitRefund > 0) {
            await db.collection<User>("users").updateOne(
              { _id: user._id },
              { $inc: { balance: unitRefund } }
            )
          }
        }

        const order: Order = {
          _id: orderId,
          userId: user._id,
          country: cleanCountry,
          packageId: pkg.packageId,
          packageName: packageDisplayName,
          category: safeCategory,
          duration: durationLabel,
          quantity: allocatedPurchases.length,
          price: actualCharged,
          currency: "KES",
          phoneNumber: phoneNumber || undefined,
          paymentMethod: "balance",
          status: "paid",
          createdAt: new Date(),
          paidAt: new Date(),
        }
        await db.collection<Order>("orders").insertOne(order)

        const balanceBefore = userFull.balance || 0
        const balanceAfter = balanceBefore - actualCharged
        await db.collection<WalletLedger>("wallet_ledgers").insertOne({
          _id: new ObjectId(),
          userId: user._id,
          amount: -actualCharged,
          type: "purchase",
          reference: `ORD-${orderId.toString().substring(18).toUpperCase()}`,
          balanceBefore,
          balanceAfter,
          createdAt: new Date(),
        })

        await db.collection("notifications").insertOne({
          _id: new ObjectId(),
          userId: user._id,
          title: "Proxy Package Activated",
          message: `${allocatedPurchases.length} ${packageDisplayName} proxy credentials in ${cleanCountry} successfully activated. Total: KES ${actualCharged.toLocaleString()}.`,
          type: "success",
          read: false,
          createdAt: new Date(),
        })

        sendTelegramAlert(
          `🛒 <b>Bambi Proxy — PACKAGE ORDER COMPLETED</b>\n\n` +
            `<b>Customer:</b> ${user.email}\n` +
            `<b>Package:</b> ${packageDisplayName}\n` +
            `<b>Location:</b> ${cleanCountry}\n` +
            `<b>Allocated:</b> ${allocatedPurchases.length} proxies\n` +
            `<b>Total:</b> KES ${actualCharged.toLocaleString()} ($${pkg.totalUsd})`
        ).catch(() => {})

        return NextResponse.json({
          success: true,
          paid: true,
          order: {
            id: orderId.toString(),
            price: actualCharged,
            quantity: allocatedPurchases.length,
            country: cleanCountry,
            category: safeCategory,
            duration: durationLabel,
            packageId: pkg.packageId,
            packageName: packageDisplayName,
          },
        })
      }

      // M-Pesa order creation for package
      const orderId = new ObjectId()
      const order: Order = {
        _id: orderId,
        userId: user._id,
        country: cleanCountry,
        packageId: pkg.packageId,
        packageName: packageDisplayName,
        category: safeCategory,
        duration: durationLabel,
        quantity: totalUnits,
        price: totalPrice,
        currency: "KES",
        phoneNumber,
        paymentMethod: "mpesa",
        status: "pending",
        createdAt: new Date(),
      }

      await db.collection<Order>("orders").insertOne(order)

      return NextResponse.json({
        success: true,
        paid: false,
        order: {
          id: orderId.toString(),
          price: totalPrice,
          quantity: totalUnits,
          country: cleanCountry,
          category: safeCategory,
          duration: durationLabel,
          packageId: pkg.packageId,
          packageName: packageDisplayName,
        },
      })
    }

    // -------------------------------------------------------------
    // DEDICATED PER-COUNTRY IP ORDER FLOW (For FB Marketplace)
    // -------------------------------------------------------------
    const quantity = Math.max(1, Math.min(50, Math.floor(Number(rawQty) || 1)))

    if (!country) {
      return NextResponse.json({ error: "Country is required" }, { status: 400 })
    }

    if (paymentMethod === "mpesa" && !phoneNumber) {
      return NextResponse.json({ error: "Phone number required for M-Pesa payment" }, { status: 400 })
    }

    const categoryFilter = buildCategoryFilter(safeCategory)

    const cleanCountry = (country || "").trim()
    const countryQuery = {
      $or: [
        { country: cleanCountry },
        { country: { $regex: new RegExp(`^${cleanCountry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } },
      ],
    }

    // Server-side pricing lookup using $and to avoid $or property overwrite
    const pricing = await db.collection<Pricing>("pricing").findOne({
      $and: [
        countryQuery,
        categoryFilter,
        { isEnabled: { $ne: false } },
      ],
    } as any)

    if (!pricing) {
      return NextResponse.json({ error: "Selected country is not available for this category" }, { status: 400 })
    }

    const unitPrice = pricing.daily || pricing.priceKES || 0
    if (unitPrice <= 0) {
      return NextResponse.json({ error: "Invalid product pricing configuration" }, { status: 400 })
    }

    const totalPrice = unitPrice * quantity

    const durationDays =
      duration === "monthly" || duration === "30" || duration === "30d"
        ? 30
        : duration === "weekly" || duration === "7" || duration === "7d"
        ? 7
        : 1

    // Verify sufficient stock for requested quantity and duration
    const availableProxies = await findAvailableProxies(
      db,
      country,
      user._id,
      safeCategory,
      quantity,
      excludeUsed !== false,
      durationDays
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
        const isCandidateMultiUser = (candidate.category || safeCategory) === "fb_marketplace"
        let lockedProxy: Proxy | null = null

        if (isCandidateMultiUser) {
          // Multi-user shared pool for Facebook Marketplace up to maxUsage set by admin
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
          // Strictly 1 user only! When purchased, turn off active status immediately
          // and mark status "sold" so it can never be sold again to any other user.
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
