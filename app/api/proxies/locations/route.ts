import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { normalizeProxyCategory, type ProxyCategory, type Pricing, type Proxy } from "@/lib/types"
import { buildCategoryFilter, findAvailableProxies } from "@/lib/fulfillment"
import { ObjectId } from "mongodb"

export const dynamic = "force-dynamic"

export interface ProxyLocationItem {
  country: string
  countryCode?: string
  stockCount: number
  inStock: boolean
}

// Standard fallback country list if none configured
const POPULAR_COUNTRIES = [
  { country: "United States", countryCode: "US" },
  { country: "United Kingdom", countryCode: "GB" },
  { country: "Canada", countryCode: "CA" },
  { country: "Germany", countryCode: "DE" },
  { country: "Australia", countryCode: "AU" },
  { country: "France", countryCode: "FR" },
  { country: "Netherlands", countryCode: "NL" },
]

export async function GET(request: NextRequest) {
  try {
    const { restrictIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictIfExpired()
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const categoryParam = searchParams.get("category") as ProxyCategory | null
    const userIdParam = searchParams.get("userId")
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

    const activeProxies = await db
      .collection<Proxy>("proxies")
      .find({
        $and: [
          categoryFilter,
          usageFilter,
          { isActive: true },
          { status: { $nin: ["expired", "dead", "disabled", "sold"] } },
          { expiresAt: { $gt: now } },
        ],
      } as any)
      .project({ country: 1, countryCode: 1 })
      .toArray()

    // Count stock per country in memory
    const stockMap = new Map<string, { count: number; countryCode?: string }>()
    for (const p of activeProxies) {
      if (!p.country) continue
      const cleanCountry = p.country.trim()
      if (!cleanCountry) continue
      const existing = stockMap.get(cleanCountry) || { count: 0, countryCode: p.countryCode }
      existing.count += 1
      if (!existing.countryCode && p.countryCode) {
        existing.countryCode = p.countryCode
      }
      stockMap.set(cleanCountry, existing)
    }

    // 2. Fetch pricing countries for this category
    const pricingDocs = await db
      .collection<Pricing>("pricing")
      .find({
        ...categoryFilter,
        isEnabled: { $ne: false },
      } as any)
      .project({ country: 1, countryCode: 1 })
      .toArray()

    // Merge pricing countries
    const locationMap = new Map<string, ProxyLocationItem>()

    // First add all countries with active stock
    for (const [countryName, data] of stockMap.entries()) {
      locationMap.set(countryName.toLowerCase(), {
        country: countryName,
        countryCode: data.countryCode || "",
        stockCount: data.count,
        inStock: data.count > 0,
      })
    }

    // Add pricing countries
    for (const p of pricingDocs) {
      if (!p.country) continue
      const clean = p.country.trim()
      const key = clean.toLowerCase()
      if (!locationMap.has(key)) {
        const stockData = stockMap.get(clean) || { count: 0 }
        locationMap.set(key, {
          country: clean,
          countryCode: p.countryCode || "",
          stockCount: stockData.count,
          inStock: stockData.count > 0,
        })
      }
    }

    // If still empty or for broader selection, add popular countries
    for (const pop of POPULAR_COUNTRIES) {
      const key = pop.country.toLowerCase()
      if (!locationMap.has(key)) {
        locationMap.set(key, {
          country: pop.country,
          countryCode: pop.countryCode,
          stockCount: 0,
          inStock: false,
        })
      }
    }

    // Sort locations: in-stock items first (highest stock to lowest), then alphabetically
    const locations = Array.from(locationMap.values()).sort((a, b) => {
      if (a.inStock && !b.inStock) return -1
      if (!a.inStock && b.inStock) return 1
      if (b.stockCount !== a.stockCount) return b.stockCount - a.stockCount
      return a.country.localeCompare(b.country)
    })

    return NextResponse.json({
      success: true,
      category: safeCategory,
      totalActiveProxies: activeProxies.length,
      locations,
    })
  } catch (error) {
    console.error("[Locations API] Failed to fetch proxy locations:", error)
    return NextResponse.json({ error: "Failed to fetch proxy locations" }, { status: 500 })
  }
}
