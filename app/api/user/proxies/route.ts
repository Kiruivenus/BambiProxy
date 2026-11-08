import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { ProxyPurchase } from "@/lib/types"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") || "active"

    const db = await getDb()
    const now = new Date()

    // Auto-update proxy statuses that have expired
    await db.collection("proxies").updateMany(
      {
        status: "available",
        expiresAt: { $lte: now },
      },
      {
        $set: { status: "expired" },
      }
    )

    const query: any = { userId: session.user._id }

    if (type === "active") {
      query.expiresAt = { $gt: now }
      query.refunded = { $ne: true }
    } else if (type === "expired") {
      query.$or = [{ expiresAt: { $lte: now } }, { refunded: true }]
    }

    const purchases = await db
      .collection<ProxyPurchase>("purchases")
      .find(query)
      .sort({ purchasedAt: -1 })
      .toArray()

    const rawIds = purchases.map((p) => p.proxyId).filter(Boolean)
    const objectIds = rawIds.map((id) => (typeof id === "string" && ObjectId.isValid(id) ? new ObjectId(id) : id))
    const proxyDocs = objectIds.length
      ? await db
          .collection("proxies")
          .find({ _id: { $in: objectIds } })
          .toArray()
      : []

    const proxyMap = new Map<string, any>()
    for (const doc of proxyDocs) {
      proxyMap.set(doc._id.toString(), doc)
    }

    // IP + Port map for fallback identification
    const ips = purchases.map((p) => p.proxy?.ip).filter(Boolean)
    const ipProxyDocs = ips.length
      ? await db
          .collection("proxies")
          .find({ ip: { $in: ips } })
          .toArray()
      : []
    const ipPortMap = new Map<string, any>()
    for (const doc of ipProxyDocs) {
      ipPortMap.set(`${doc.ip.trim()}:${doc.port}`, doc)
    }

    const fallbackUser = session.user.socks5Username || undefined
    const fallbackPass = session.user.socks5Password || undefined
    const platformSettings = await getPlatformSettings()
    const maxReplacements = platformSettings.maxReplacementsPerProxy ?? 3
    const replacementCooldownHours =
      typeof platformSettings.replacementCooldownHours === "number" &&
      platformSettings.replacementCooldownHours >= 0
        ? platformSettings.replacementCooldownHours
        : 3

    return NextResponse.json({
      maxReplacements,
      replacementCooldownHours,
      proxies: purchases.map((p) => {
        const linkedProxy =
          (p.proxyId ? proxyMap.get(p.proxyId.toString()) : null) ||
          (p.proxy?.ip && p.proxy?.port ? ipPortMap.get(`${p.proxy.ip.trim()}:${p.proxy.port}`) : null)

        const isDead = Boolean(
          (linkedProxy && (linkedProxy.status === "dead" || linkedProxy.isActive === false || linkedProxy.status === "disabled")) ||
            (p as any).status === "dead" ||
            (p.proxy as any)?.status === "dead"
        )

        return {
          id: p._id.toString(),
          ip: p.proxy.ip,
          port: p.proxy.port,
          username: p.proxy.username || fallbackUser,
          password: p.proxy.password || fallbackPass,
          country: p.proxy.country,
          countryCode: p.proxy.countryCode,
          category: p.proxy.category || linkedProxy?.category || "residential",
          city: p.proxy.city || linkedProxy?.city,
          state: p.proxy.state || linkedProxy?.state,
          protocol: p.proxy.protocol || linkedProxy?.protocol || "socks5",
          expiresAt: p.expiresAt,
          purchasedAt: p.purchasedAt,
          replacementCount: p.replacementCount || 0,
          lastReplacedAt: p.lastReplacedAt ? p.lastReplacedAt.toISOString() : undefined,
          maxReplacements,
          replacementCooldownHours,
          isExpired: p.expiresAt <= now || Boolean(p.refunded),
          status: p.refunded
            ? "expired"
            : isDead
              ? "dead"
              : p.expiresAt <= now
                ? "expired"
                : "available",
          uniqueCode: p.uniqueCode,
          note: p.note || "",
          refunded: Boolean(p.refunded),
          refundAmount: p.refundAmount || 0,
          hasRefundTicket: Boolean(p.refundTicketId),
        }
      }),
    })
  } catch (error) {
    console.error("Proxies fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch proxies" }, { status: 500 })
  }
}
