import { NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category") // "residential" | "static_isp" | "fb_marketplace"

    const [db, settings] = await Promise.all([
      getDb(),
      getPlatformSettings(),
    ])

    const rate = settings.kesToUsdRate || 130

    const query: any = { isEnabled: { $ne: false } }
    if (category === "residential" || category === "static_isp" || category === "fb_marketplace") {
      query.category = category
    }

    let packages = await db
      .collection<ProxyPackage>("proxy_packages")
      .find(query)
      .sort({ sortOrder: 1, totalUsd: 1 })
      .toArray()

    // If database has no packages yet, automatically seed the defaults
    if (packages.length === 0) {
      const defaultsToSeed = [
        ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
        ...DEFAULT_STATIC_ISP_GB_PACKAGES,
        ...DEFAULT_FB_MARKETPLACE_PACKAGES,
      ]

      try {
        await db.collection("proxy_packages").insertMany(
          defaultsToSeed.map((p) => {
            const { _id, ...rest } = p as any
            return { ...rest, createdAt: new Date(), updatedAt: new Date() }
          })
        )
      } catch (seedErr) {
        console.error("Auto-seeding proxy packages error:", seedErr)
      }

      packages = (category
        ? defaultsToSeed.filter((p) => p.category === category)
        : defaultsToSeed) as any[]
    }

    const formatted = packages.map((p) => {
      const totalKes = p.totalKes || Math.round(p.totalUsd * rate)
      return {
        ...p,
        id: p._id ? String(p._id) : p.packageId,
        totalKes,
      }
    })

    return NextResponse.json(
      {
        success: true,
        packages: formatted,
        kesToUsdRate: rate,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    )
  } catch (error: any) {
    console.error("Fetch proxy packages error:", error)
    return NextResponse.json({ error: "Failed to fetch packages" }, { status: 500 })
  }
}
