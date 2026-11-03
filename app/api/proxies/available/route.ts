import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { normalizeProxyCategory, type ProxyCategory } from "@/lib/types"
import { findAvailableProxies } from "@/lib/fulfillment"
import { ObjectId } from "mongodb"

export async function GET(request: NextRequest) {
  try {
    const { restrictIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictIfExpired()
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const database = await getDb()
    const { searchParams } = new URL(request.url)
    const country = searchParams.get("country")
    const userIdParam = searchParams.get("userId")
    const categoryParam = searchParams.get("category") as ProxyCategory | null
    const excludeUsed = searchParams.get("excludeUsed") !== "false"
    const validityDaysParam = Number(searchParams.get("validityDays")) || 0
    const quantityParam = Number(searchParams.get("quantity")) || 1

    if (!country) {
      return NextResponse.json({ error: "Country is required" }, { status: 400 })
    }

    const safeCategory = normalizeProxyCategory(categoryParam)
    let userObjId: ObjectId | null = null
    if (userIdParam) {
      try {
        userObjId = new ObjectId(userIdParam)
      } catch {}
    }

    // Retrieve unpurchased available proxies matching validity duration and category
    const availableList = await findAvailableProxies(
      database,
      country,
      userObjId || new ObjectId(),
      safeCategory,
      Math.max(1, Math.min(100, quantityParam)),
      excludeUsed && Boolean(userObjId),
      validityDaysParam
    )

    const availableCount = availableList.length
    const selectedProxy = availableList.length > 0 ? availableList[0] : null

    let proxy = null
    if (selectedProxy) {
      proxy = {
        id: selectedProxy._id.toString(),
        country: selectedProxy.country,
        category: selectedProxy.category || safeCategory,
        expiresAt: selectedProxy.expiresAt.toISOString(),
      }
    }

    return NextResponse.json({
      available: availableCount > 0,
      count: availableCount,
      proxy,
    })
  } catch (error) {
    console.error("Availability check error:", error)
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 })
  }
}
