import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()

    const { id } = await params
    const updates = await request.json()

    const safeUpdates: Record<string, any> = { updatedAt: new Date() }
    if (updates.country !== undefined) safeUpdates.country = updates.country
    if (updates.countryCode !== undefined) safeUpdates.countryCode = updates.countryCode
    if (updates.category !== undefined) {
      safeUpdates.category = normalizeProxyCategory(updates.category)
    }
    if (updates.daily !== undefined) {
      const numericPrice = Number(updates.daily)
      safeUpdates.daily = numericPrice
      safeUpdates.priceKES = numericPrice
    }
    if (updates.durationDays !== undefined) {
      safeUpdates.durationDays = Number(updates.durationDays) || 1
    }
    if (updates.description !== undefined) {
      safeUpdates.description = updates.description
    }
    if (updates.isPopular !== undefined) {
      safeUpdates.isPopular = Boolean(updates.isPopular)
    }
    if (updates.isEnabled !== undefined) {
      safeUpdates.isEnabled = Boolean(updates.isEnabled)
    }

    const db = await getDb()
    await db.collection("pricing").updateOne({ _id: new ObjectId(id) }, { $set: safeUpdates })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden" || error.message?.includes("vercel resources exceeded")) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Pricing update error:", error)
    return NextResponse.json({ error: "Failed to update pricing" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()

    const { id } = await params

    const db = await getDb()
    await db.collection("pricing").deleteOne({ _id: new ObjectId(id) })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Pricing deletion error:", error)
    return NextResponse.json({ error: "Failed to delete pricing" }, { status: 500 })
  }
}
