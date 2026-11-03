import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import type { Proxy, ProxyCategory } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"

export async function GET(request: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number(searchParams.get("page")) || 1)
    const limit = Math.max(1, Math.min(250, Number(searchParams.get("limit")) || 50))
    const search = searchParams.get("search") || ""
    const status = searchParams.get("status") || ""
    const category = searchParams.get("category") || ""
    const isActiveParam = searchParams.get("isActive")

    const db = await getDb()
    const andConditions: Record<string, any>[] = []

    if (search) {
      andConditions.push({
        $or: [
          { ip: { $regex: search, $options: "i" } },
          { country: { $regex: search, $options: "i" } },
          { username: { $regex: search, $options: "i" } },
          { city: { $regex: search, $options: "i" } },
        ],
      })
    }

    if (category === "static_isp") {
      andConditions.push({ category: "static_isp" })
    } else if (category === "fb_marketplace") {
      andConditions.push({ category: "fb_marketplace" })
    } else if (category === "residential") {
      andConditions.push({
        $or: [{ category: "residential" }, { category: { $exists: false } }, { category: null }],
      })
    }

    if (status) {
      andConditions.push({ status })
    }

    if (isActiveParam === "true" || isActiveParam === "false") {
      andConditions.push({ isActive: isActiveParam === "true" })
    }

    const query: Record<string, any> = andConditions.length > 0 ? { $and: andConditions } : {}

    const total = await db.collection<Proxy>("proxies").countDocuments(query)
    const proxies = await db
      .collection<Proxy>("proxies")
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    return NextResponse.json({
      proxies: proxies.map((p) => ({
        id: p._id.toString(),
        ip: p.ip,
        port: p.port,
        username: p.username,
        password: p.password,
        country: p.country,
        countryCode: p.countryCode,
        category: normalizeProxyCategory(p.category),
        city: p.city,
        state: p.state,
        protocol: p.protocol || "http",
        planDuration: p.planDuration || (p.validityDays === 1 ? "daily" : p.validityDays === 7 ? "weekly" : p.validityDays === 30 ? "monthly" : undefined),
        validityDays: p.validityDays,
        maxUsage: p.maxUsage,
        currentUsage: p.currentUsage,
        expiresAt: p.expiresAt,
        isActive: p.isActive,
        status: p.status || "available",
        createdAt: p.createdAt,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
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
    console.error("Admin proxies fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch proxies" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const {
      ip,
      port,
      username,
      password,
      country,
      countryCode,
      category = "residential",
      city,
      state,
      protocol = "http",
      planDuration,
      validityDays,
      maxUsage,
      expiresAt,
    } = await request.json()

    const safeCategory: ProxyCategory = normalizeProxyCategory(category)
    const isMultiUser = safeCategory === "fb_marketplace"

    if (!ip || !port || !country || !countryCode || !expiresAt || (isMultiUser && !maxUsage)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const db = await getDb()
    const numericPort = Number(port)

    // Duplicate check for active identical ip:port
    const duplicate = await db.collection<Proxy>("proxies").findOne({
      ip: ip.trim(),
      port: numericPort,
      expiresAt: { $gt: new Date() },
    })

    if (duplicate) {
      return NextResponse.json(
        { error: `Duplicate endpoint ${ip}:${numericPort} already exists in active inventory.` },
        { status: 400 }
      )
    }

    const expiryDate = new Date(expiresAt)
    const now = new Date()
    const status: "available" | "expired" = expiryDate <= now ? "expired" : "available"
    const enforcedMaxUsage = isMultiUser ? Math.max(1, Number(maxUsage) || 5) : 1

    // Infer planDuration and validityDays if not explicitly provided
    let safePlanDuration: "daily" | "weekly" | "monthly" | "six_months" | "custom" =
      planDuration ||
      (validityDays === 1
        ? "daily"
        : validityDays === 7
        ? "weekly"
        : validityDays === 30
        ? "monthly"
        : validityDays >= 180
        ? "six_months"
        : "custom")

    let safeValidityDays: number =
      Number(validityDays) ||
      (safePlanDuration === "daily"
        ? 1
        : safePlanDuration === "weekly"
        ? 7
        : safePlanDuration === "monthly"
        ? 30
        : safePlanDuration === "six_months"
        ? 180
        : Math.max(1, Math.round((expiryDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))))

    const proxy: Proxy = {
      _id: new ObjectId(),
      ip: ip.trim(),
      port: numericPort,
      username: username || undefined,
      password: password || undefined,
      country,
      countryCode,
      category: safeCategory,
      city: city || undefined,
      state: state || undefined,
      protocol: protocol === "socks5" || protocol === "both" ? protocol : "http",
      planDuration: safePlanDuration,
      validityDays: safeValidityDays,
      maxUsage: enforcedMaxUsage,
      currentUsage: 0,
      expiresAt: expiryDate,
      isActive: true,
      status,
      createdAt: new Date(),
    }

    await db.collection<Proxy>("proxies").insertOne(proxy)

    return NextResponse.json({ success: true, proxy: { id: proxy._id.toString() } })
  } catch (error: any) {
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message?.includes("vercel resources exceeded")
    ) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Proxy creation error:", error)
    return NextResponse.json({ error: "Failed to create proxy" }, { status: 500 })
  }
}
