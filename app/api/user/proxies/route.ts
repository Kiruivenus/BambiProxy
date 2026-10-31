import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { ProxyPurchase } from "@/lib/types"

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
    } else if (type === "expired") {
      query.expiresAt = { $lte: now }
    }

    const purchases = await db.collection<ProxyPurchase>("purchases").find(query).sort({ purchasedAt: -1 }).toArray()

    // Lookup actual proxy documents by proxyId
    const proxyIds = purchases.map((p) => p.proxyId).filter(Boolean)
    const proxyDocs = proxyIds.length
      ? await db
          .collection("proxies")
          .find({ _id: { $in: proxyIds } })
          .toArray()
      : []

    const proxyMap = new Map(proxyDocs.map((doc: any) => [doc._id.toString(), doc]))

    return NextResponse.json({
      proxies: purchases.map((p) => {
        const linkedProxy = p.proxyId ? proxyMap.get(p.proxyId.toString()) : null
        return {
          id: p._id.toString(),
          ip: p.proxy.ip,
          port: p.proxy.port,
          username: p.proxy.username,
          password: p.proxy.password,
          country: p.proxy.country,
          countryCode: p.proxy.countryCode,
          category: p.proxy.category || linkedProxy?.category || "residential",
          city: p.proxy.city || linkedProxy?.city,
          state: p.proxy.state || linkedProxy?.state,
          protocol: p.proxy.protocol || linkedProxy?.protocol || "http",
          expiresAt: p.expiresAt,
          purchasedAt: p.purchasedAt,
          isExpired: p.expiresAt <= now,
          status: linkedProxy?.status === "dead" ? "dead" : p.expiresAt <= now ? "expired" : "available",
          uniqueCode: p.uniqueCode,
        }
      }),
    })
  } catch (error) {
    console.error("Proxies fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch proxies" }, { status: 500 })
  }
}
