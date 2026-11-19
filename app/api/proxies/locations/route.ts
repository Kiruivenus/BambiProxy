import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { normalizeProxyCategory, type ProxyCategory, type Pricing, type Proxy } from "@/lib/types"
import { buildCategoryFilter, findAvailableProxies } from "@/lib/fulfillment"
import { ObjectId } from "mongodb"

export const revalidate = 60

export interface ProxyLocationItem {
  country: string
  countryCode?: string
  stockCount: number
  inStock: boolean
}

export async function GET(request: NextRequest) {
  try {
    const { restrictIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictIfExpired()
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const categoryParam = searchParams.get("category") as ProxyCategory | null
    const userIdParam = searchParams.get("userId")
    const validityDaysParam = Number(searchParams.get("validityDays")) || 0
    const safeCategory = normalizeProxyCategory(categoryParam)

    let userObjId: ObjectId | null = null
    if (userIdParam) {
      try {
        userObjId = new ObjectId(userIdParam)
      } catch {}
    }

    const categoryFilter = buildCategoryFilter(safeCategory)
    const isMultiUser = safeCategory === "fb_marketplace"
    const now = new Date()

    // Active proxies must be alive and unexpired in the DB (> now + 2 minutes safety buffer)
    const expiryThreshold = new Date(now.getTime() + 2 * 60 * 1000)

    // User exclusion filter: track endpoints the user actively holds right now
    const activePurchasedEndpoints = new Set<string>()
    if (userObjId) {
      try {
        const userPurchases = await db
          .collection<any>("purchases")
          .find({ userId: userObjId })
          .toArray()
        const nowTime = now.getTime()
        for (const p of userPurchases) {
          const pExp = p.expiresAt instanceof Date ? p.expiresAt.getTime() : new Date(p.expiresAt).getTime()
          if (pExp > nowTime && p.proxy?.ip && p.proxy?.port) {
            activePurchasedEndpoints.add(`${p.proxy.ip.trim()}:${p.proxy.port}`)
          }
        }
      } catch {}
    }

    // 1. Find all distinct countries currently in active proxies inventory
    const usageFilter: any = isMultiUser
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

    const planDurationClause: any =
      validityDaysParam === 1
        ? {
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
        : validityDaysParam === 7
        ? {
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
        : validityDaysParam === 30
        ? {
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
        : validityDaysParam >= 180
        ? {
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
        : null

    const activeProxies = await db
      .collection<Proxy>("proxies")
      .find({
        $and: [
          categoryFilter,
          usageFilter,
          { isActive: true },
          { status: { $nin: ["expired", "dead", "disabled", "sold"] } },
          { expiresAt: { $gt: expiryThreshold } },
          ...(planDurationClause ? [planDurationClause] : []),
        ],
      } as any)
      .project({ ip: 1, port: 1, country: 1, countryCode: 1 })
      .toArray()

    // Count stock per country in memory (case-insensitive keys)
    const stockMap = new Map<string, { count: number; countryCode?: string }>()
    for (const p of activeProxies) {
      if (!p.country) continue
      const cleanCountry = p.country.trim()
      if (!cleanCountry) continue
      
      // If userObjId provided, verify user doesn't already hold this endpoint actively
      if (p.ip && p.port) {
        const epKey = `${p.ip.trim()}:${p.port}`
        if (activePurchasedEndpoints.has(epKey)) {
          continue
        }
      }

      const key = cleanCountry.toLowerCase()
      const existing = stockMap.get(key) || { count: 0, countryCode: p.countryCode }
      existing.count += 1
      if (!existing.countryCode && p.countryCode) {
        existing.countryCode = p.countryCode
      }
      stockMap.set(key, existing)
    }

    // 2. Fetch configured available countries for this category
    const pricingDocs = await db
      .collection<Pricing>("pricing")
      .find({
        ...categoryFilter,
        isEnabled: { $ne: false },
      } as any)
      .project({ country: 1, countryCode: 1 })
      .toArray()

    const locationMap = new Map<string, ProxyLocationItem>()

    if (pricingDocs.length > 0) {
      // Strictly surface only countries configured and enabled by admin for this category
      for (const p of pricingDocs) {
        if (!p.country) continue
        const clean = p.country.trim()
        const key = clean.toLowerCase()
        const stockData = stockMap.get(key) || { count: 0 }
        locationMap.set(key, {
          country: clean,
          countryCode: p.countryCode || "",
          stockCount: stockData.count,
          inStock: stockData.count > 0,
        })
      }
    } else {
      // Check if admin has configured Available Countries anywhere in the system
      const anyPricingConfigured = await db.collection("pricing").countDocuments({ isEnabled: { $ne: false } })
      if (anyPricingConfigured === 0) {
        // Fallback for fresh development/installation with zero configured available countries
        for (const [countryName, data] of stockMap.entries()) {
          locationMap.set(countryName.toLowerCase(), {
            country: countryName,
            countryCode: data.countryCode || "",
            stockCount: data.count,
            inStock: data.count > 0,
          })
        }
      }
      // If admin has configured Available Countries for other categories, strictly return empty (no leak)
    }

    // Sort locations: in-stock items first (highest stock to lowest), then alphabetically
    const locations = Array.from(locationMap.values()).sort((a, b) => {
      if (a.inStock && !b.inStock) return -1
      if (!a.inStock && b.inStock) return 1
      if (b.stockCount !== a.stockCount) return b.stockCount - a.stockCount
      return a.country.localeCompare(b.country)
    })

    const cacheControl = userObjId
      ? "private, no-store"
      : "public, s-maxage=60, stale-while-revalidate=120"

    return NextResponse.json(
      {
        success: true,
        category: safeCategory,
        totalActiveProxies: activeProxies.length,
        locations,
      },
      {
        headers: {
          "Cache-Control": cacheControl,
        },
      }
    )
  } catch (error) {
    console.error("[Locations API] Failed to fetch proxy locations:", error)
    return NextResponse.json({ error: "Failed to fetch proxy locations" }, { status: 500 })
  }
}
