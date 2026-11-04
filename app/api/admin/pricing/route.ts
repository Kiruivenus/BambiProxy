import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import type { Pricing, ProxyCategory } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"

export async function GET() {
  try {
    await requireAdmin()

    const db = await getDb()
    const pricing = await db.collection<Pricing>("pricing").find().sort({ country: 1 }).toArray()

    return NextResponse.json({
      pricing: pricing.map((p) => ({
        id: p._id.toString(),
        country: p.country,
        countryCode: p.countryCode || "",
        category: normalizeProxyCategory(p.category),
        daily: p.daily || p.priceKES || 0,
        durationDays: p.durationDays || (p.category === "static_isp" ? 30 : 1),
        description: p.description || "",
        isPopular: Boolean(p.isPopular),
        isEnabled: p.isEnabled !== false,
      })),
    })
  } catch (error: any) {
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message?.includes("vercel resources exceeded")
    ) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Pricing fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch pricing" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const {
      country,
      countryCode,
      daily,
      category = "residential",
      durationDays,
      description,
      isPopular = false,
    } = await request.json()

    if (!country || !countryCode) {
      return NextResponse.json({ error: "Country name and country code are required" }, { status: 400 })
    }

    const safeCategory: ProxyCategory = normalizeProxyCategory(category)
    const numericPrice = typeof daily === "number" || typeof daily === "string" ? Math.max(0, Number(daily) || 0) : 0
    const numericDays = Number(durationDays) || (safeCategory === "static_isp" ? 30 : 1)

    const db = await getDb()

    const categoryMatch =
      safeCategory === "static_isp"
        ? { category: "static_isp" }
        : safeCategory === "fb_marketplace"
        ? { category: "fb_marketplace" }
        : { $or: [{ category: "residential" }, { category: { $exists: false } }, { category: null }] }

    const existing = await db.collection<Pricing>("pricing").findOne({
      countryCode,
      ...categoryMatch,
    } as any)

    if (existing) {
      await db.collection<Pricing>("pricing").updateOne(
        { _id: existing._id },
        {
          $set: {
            country,
            countryCode,
            category: safeCategory,
            daily: numericPrice,
            priceKES: numericPrice,
            durationDays: numericDays,
            description: description || undefined,
            isPopular: Boolean(isPopular),
            isEnabled: true,
            updatedAt: new Date(),
          },
        }
      )
    } else {
      const pricing: Pricing = {
        _id: new ObjectId(),
        country,
        countryCode,
        category: safeCategory,
        daily: numericPrice,
        priceKES: numericPrice,
        durationDays: numericDays,
        description: description || undefined,
        isPopular: Boolean(isPopular),
        isEnabled: true,
        updatedAt: new Date(),
      }
      await db.collection<Pricing>("pricing").insertOne(pricing)
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message?.includes("vercel resources exceeded")
    ) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Pricing creation error:", error)
    return NextResponse.json({ error: "Failed to create pricing" }, { status: 500 })
  }
}
