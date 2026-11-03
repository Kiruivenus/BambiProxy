import { NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import { ObjectId } from "mongodb"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await requireAdmin()
    const [db, settings] = await Promise.all([getDb(), getPlatformSettings()])
    const rate = settings.kesToUsdRate || 130

    let packages = await db
      .collection<ProxyPackage>("proxy_packages")
      .find({})
      .sort({ category: 1, sortOrder: 1, totalUsd: 1 })
      .toArray()

    if (packages.length === 0) {
      const defaults = [
        ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
        ...DEFAULT_STATIC_ISP_GB_PACKAGES,
        ...DEFAULT_FB_MARKETPLACE_PACKAGES,
      ]
      await db.collection("proxy_packages").insertMany(
        defaults.map((p) => {
          const { _id, ...rest } = p as any
          return { ...rest, createdAt: new Date(), updatedAt: new Date() }
        })
      )
      packages = defaults as any[]
    }

    const formatted = packages.map((p) => ({
      ...p,
      id: p._id ? String(p._id) : p.packageId,
      totalKes: p.totalKes || Math.round(p.totalUsd * rate),
    }))

    return NextResponse.json({
      success: true,
      packages: formatted,
      kesToUsdRate: rate,
    })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Admin fetch packages error:", error)
    return NextResponse.json({ error: "Failed to fetch packages" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const db = await getDb()

    // Special action: Reset to default packages
    if (body.action === "reset_defaults") {
      await db.collection("proxy_packages").deleteMany({})
      const defaults = [
        ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
        ...DEFAULT_STATIC_ISP_GB_PACKAGES,
        ...DEFAULT_FB_MARKETPLACE_PACKAGES,
      ]
      await db.collection("proxy_packages").insertMany(
        defaults.map((p) => {
          const { _id, ...rest } = p as any
          return { ...rest, createdAt: new Date(), updatedAt: new Date() }
        })
      )
      return NextResponse.json({ success: true, message: "Packages reset to default successfully." })
    }

    const {
      category = "residential",
      unitType,
      title,
      packageLabel = "Regular Package",
      amount,
      bonusAmount = 0,
      unitPriceUsd,
      originalUnitPriceUsd,
      unitPriceLabel,
      totalUsd,
      originalTotalUsd,
      specialOffer,
      discountBadge = "",
      extraBonusLabel = "--",
      validityDays,
      planDuration,
      features = [],
      isPopular = false,
      isEnabled = true,
      sortOrder = 99,
    } = body

    if (!title || !amount || !unitPriceUsd || !totalUsd) {
      return NextResponse.json({ error: "Missing required fields: title, amount, unitPriceUsd, totalUsd" }, { status: 400 })
    }

    const safeUnitType = unitType || (category === "static_isp" ? "gb" : "ips")
    const packageId = body.packageId || `${category}-${amount}-${safeUnitType}-${Date.now().toString(36)}`

    const newPkg = {
      packageId,
      category,
      unitType: safeUnitType,
      title,
      packageLabel,
      amount: Number(amount),
      bonusAmount: Number(bonusAmount) || 0,
      unitPriceUsd: Number(unitPriceUsd),
      originalUnitPriceUsd: originalUnitPriceUsd ? Number(originalUnitPriceUsd) : Number(unitPriceUsd),
      unitPriceLabel: unitPriceLabel || undefined,
      totalUsd: Number(totalUsd),
      originalTotalUsd: originalTotalUsd ? Number(originalTotalUsd) : Number(totalUsd),
      specialOffer: specialOffer || undefined,
      discountBadge: discountBadge || "",
      extraBonusLabel: extraBonusLabel || "--",
      validityDays: validityDays !== undefined ? Number(validityDays) : (category === "fb_marketplace" ? 1 : (category === "static_isp" ? 30 : 180)),
      planDuration: planDuration || undefined,
      features: Array.isArray(features) && features.length > 0 ? features : [
        category === "fb_marketplace"
          ? "Facebook Marketplace Clean Residential"
          : safeUnitType === "gb"
          ? "180 days Validity"
          : "20M+ Residential IPs",
        "High Success Rate",
        "Regularly Updated Pool",
        "HTTP/SOCKS Protocols",
      ],
      isPopular: Boolean(isPopular),
      isEnabled: isEnabled !== false,
      sortOrder: Number(sortOrder) || 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const res = await db.collection("proxy_packages").insertOne(newPkg)
    return NextResponse.json({ success: true, id: String(res.insertedId) })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Admin create package error:", error)
    return NextResponse.json({ error: "Failed to create package" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const { id, packageId, ...updates } = body

    if (!id && !packageId) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 })
    }

    const db = await getDb()
    const filter: any = {}
    if (id && ObjectId.isValid(id)) {
      filter._id = new ObjectId(id)
    } else if (packageId) {
      filter.packageId = packageId
    } else {
      filter._id = id
    }

    if (updates.amount !== undefined) updates.amount = Number(updates.amount)
    if (updates.bonusAmount !== undefined) updates.bonusAmount = Number(updates.bonusAmount)
    if (updates.unitPriceUsd !== undefined) updates.unitPriceUsd = Number(updates.unitPriceUsd)
    if (updates.originalUnitPriceUsd !== undefined) updates.originalUnitPriceUsd = Number(updates.originalUnitPriceUsd)
    if (updates.totalUsd !== undefined) updates.totalUsd = Number(updates.totalUsd)
    if (updates.originalTotalUsd !== undefined) updates.originalTotalUsd = Number(updates.originalTotalUsd)
    if (updates.sortOrder !== undefined) updates.sortOrder = Number(updates.sortOrder)
    if (updates.validityDays !== undefined) updates.validityDays = Number(updates.validityDays)
    updates.updatedAt = new Date()

    await db.collection("proxy_packages").updateOne(filter, { $set: updates })

    return NextResponse.json({ success: true, message: "Package updated successfully." })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Admin update package error:", error)
    return NextResponse.json({ error: "Failed to update package" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 })
    }

    const db = await getDb()
    const filter: any = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { packageId: id }
    await db.collection("proxy_packages").deleteOne(filter)

    return NextResponse.json({ success: true, message: "Package deleted successfully." })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Admin delete package error:", error)
    return NextResponse.json({ error: "Failed to delete package" }, { status: 500 })
  }
}
