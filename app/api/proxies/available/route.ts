import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import type { Proxy, ProxyCategory } from "@/lib/types"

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

    if (!country) {
      return NextResponse.json({ error: "Country is required" }, { status: 400 })
    }

    const categoryCondition: any =
      categoryParam === "static_isp"
        ? { category: "static_isp" }
        : categoryParam === "fb_marketplace"
        ? { category: "fb_marketplace" }
        : {
            $or: [
              { category: "residential" },
              { category: { $exists: false } },
              { category: null },
            ],
          }

    // If userId is provided, get the actual proxy that would be selected for this user
    let selectedProxy = null
    if (userIdParam) {
      const { ObjectId } = await import("mongodb")
      const userId = new ObjectId(userIdParam)

      const userPurchases = await database
        .collection("purchases")
        .find(
          excludeUsed
            ? { userId }
            : {
                userId,
                expiresAt: { $gt: new Date() },
              }
        )
        .toArray()

      const purchasedProxyIds = userPurchases.map((p: any) => p.proxyId).filter(Boolean)
      const usedIps = excludeUsed
        ? Array.from(new Set(userPurchases.map((p: any) => p.proxy?.ip).filter(Boolean)))
        : []

      const now = new Date()
      const sixHoursFromNow = new Date(now.getTime() + 6 * 60 * 60 * 1000)

      // First try to find a proxy with more than 6 hours until expiry (sorted by expiry desc - freshest first)
      const freshProxy = await database
        .collection<Proxy>("proxies")
        .find({
          country,
          ...categoryCondition,
          isActive: true,
          status: { $nin: ["expired", "dead"] },
          expiresAt: { $gt: sixHoursFromNow },
          $expr: { $lt: ["$currentUsage", "$maxUsage"] },
          _id: { $nin: purchasedProxyIds },
          ...(usedIps.length > 0 ? { ip: { $nin: usedIps } } : {}),
        })
        .sort({ expiresAt: -1 })
        .limit(1)
        .toArray()

      if (freshProxy.length > 0) {
        selectedProxy = freshProxy[0]
      } else {
        // Fallback: If no fresh proxies, get any available proxy
        const anyProxy = await database
          .collection<Proxy>("proxies")
          .find({
            country,
            ...categoryCondition,
            isActive: true,
            status: { $nin: ["expired", "dead"] },
            expiresAt: { $gt: now },
            $expr: { $lt: ["$currentUsage", "$maxUsage"] },
            _id: { $nin: purchasedProxyIds },
          ...(usedIps.length > 0 ? { ip: { $nin: usedIps } } : {}),
          })
          .sort({ expiresAt: -1 })
          .limit(1)
          .toArray()

        if (anyProxy.length > 0) {
          selectedProxy = anyProxy[0]
        }
      }
    } else {
      // If no userId, just get the first available proxy
      const baseQuery: any = {
        country,
        ...categoryCondition,
        isActive: true,
        status: { $nin: ["expired", "dead"] },
        expiresAt: { $gt: new Date() },
        $expr: { $lt: ["$currentUsage", "$maxUsage"] },
      }

      selectedProxy = await database.collection<Proxy>("proxies").findOne(baseQuery)
    }

    const query: any = {
      country,
      ...categoryCondition,
      isActive: true,
      status: { $nin: ["expired", "dead"] },
      expiresAt: { $gt: new Date() },
      $expr: { $lt: ["$currentUsage", "$maxUsage"] },
    }

    const availableCount = await database.collection<Proxy>("proxies").countDocuments(query)

    let proxy = null
    if (selectedProxy) {
      proxy = {
        id: selectedProxy._id.toString(),
        country: selectedProxy.country,
        category: selectedProxy.category || "residential",
        expiresAt: selectedProxy.expiresAt.toISOString(),
      }
    }

    return NextResponse.json({ available: availableCount > 0, count: availableCount, proxy })
  } catch (error) {
    console.error("Availability check error:", error)
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 })
  }
}
