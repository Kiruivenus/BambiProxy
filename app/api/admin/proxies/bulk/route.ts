import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import type { Proxy, ProxyCategory } from "@/lib/types"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAdmin()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const { proxies } = await request.json()

    if (!Array.isArray(proxies) || proxies.length === 0) {
      return NextResponse.json({ error: "Invalid proxies data" }, { status: 400 })
    }

    const db = await getDb()
    const now = new Date()

    // Deduplicate intra-batch and check active DB endpoints
    const candidateIps = Array.from(new Set(proxies.map((p: any) => String(p.ip || "").trim()).filter(Boolean)))
    const existingActive = candidateIps.length
      ? await db
          .collection<Proxy>("proxies")
          .find({ ip: { $in: candidateIps }, expiresAt: { $gt: now } })
          .project({ ip: 1, port: 1 })
          .toArray()
      : []

    const seenEndpoints = new Set<string>(existingActive.map((doc: any) => `${doc.ip}:${doc.port}`))

    const proxyDocs: Proxy[] = []
    let skippedDuplicates = 0

    for (const p of proxies) {
      const cleanIp = String(p.ip || "").trim()
      const cleanPort = Number.parseInt(String(p.port), 10)
      if (!cleanIp || isNaN(cleanPort)) continue

      const endpointKey = `${cleanIp}:${cleanPort}`
      if (seenEndpoints.has(endpointKey)) {
        skippedDuplicates++
        continue
      }
      seenEndpoints.add(endpointKey)

      const expiresAt = new Date(p.expiresAt)
      const status: "available" | "expired" | "dead" = p.status || (expiresAt <= now ? "expired" : "available")
      const safeCategory: ProxyCategory = normalizeProxyCategory(p.category)

      let safePlanDuration: "daily" | "weekly" | "monthly" | "six_months" | "custom" =
        p.planDuration ||
        (p.validityDays === 1
          ? "daily"
          : p.validityDays === 7
          ? "weekly"
          : p.validityDays === 30
          ? "monthly"
          : p.validityDays >= 180
          ? "six_months"
          : "custom")

      let safeValidityDays: number =
        Number(p.validityDays) ||
        (safePlanDuration === "daily"
          ? 1
          : safePlanDuration === "weekly"
          ? 7
          : safePlanDuration === "monthly"
          ? 30
          : safePlanDuration === "six_months"
          ? 180
          : Math.max(1, Math.round((expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))))

      proxyDocs.push({
        _id: new ObjectId(),
        ip: cleanIp,
        port: cleanPort,
        username: p.username || undefined,
        password: p.password || undefined,
        country: p.country,
        countryCode: p.countryCode,
        category: safeCategory,
        city: p.city || undefined,
        state: p.state || undefined,
        protocol: p.protocol === "socks5" || p.protocol === "both" ? p.protocol : "http",
        planDuration: safePlanDuration,
        validityDays: safeValidityDays,
        maxUsage:
          safeCategory === "fb_marketplace"
            ? Math.max(1, Number.parseInt(String(p.maxUsage), 10) || 5)
            : 1,
        currentUsage: 0,
        expiresAt,
        isActive: true,
        status,
        createdAt: new Date(),
      })
    }

    if (proxyDocs.length > 0) {
      await db.collection<Proxy>("proxies").insertMany(proxyDocs)
    }

    return NextResponse.json({
      success: true,
      count: proxyDocs.length,
      skippedDuplicates,
    })
  } catch (error: any) {
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message?.includes("vercel resources exceeded")
    ) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Bulk proxy creation error:", error)
    return NextResponse.json({ error: "Failed to create proxies" }, { status: 500 })
  }
}
