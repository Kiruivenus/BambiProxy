import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import type { Pricing } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const { restrictIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictIfExpired()
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const db = await getDb()
    const pricing = await db
      .collection<Pricing>("pricing")
      .find({ isEnabled: { $ne: false } })
      .sort({ daily: 1, country: 1 })
      .toArray()

    return NextResponse.json(
      {
        pricing: pricing.map((p) => ({
          id: String(p._id),
          country: p.country,
          countryCode: p.countryCode || "",
          category: normalizeProxyCategory(p.category),
          daily: p.daily || p.priceKES || 0,
          durationDays: p.durationDays || (p.category === "static_isp" ? 30 : 1),
          description: p.description || "",
          isPopular: Boolean(p.isPopular),
        })),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    )
  } catch (error) {
    console.error("Pricing fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch pricing" }, { status: 500 })
  }
}
