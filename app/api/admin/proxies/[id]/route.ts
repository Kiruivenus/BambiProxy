import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"
import { normalizeProxyCategory } from "@/lib/types"
import { ObjectId } from "mongodb"

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const { id } = await params

    const db = await getDb()
    await db.collection("proxies").deleteOne({ _id: new ObjectId(id) })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden" || error.message?.includes("vercel resources exceeded")) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Proxy deletion error:", error)
    return NextResponse.json({ error: "Failed to delete proxy" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAdmin()
    const { restrictActionsIfExpired } = await import("@/lib/subscription")
    const restricted = await restrictActionsIfExpired(user.role)
    if (restricted) return NextResponse.json({ error: restricted }, { status: 403 })

    const { id } = await params
    const updates = await request.json()

    const db = await getDb()
    const existingProxy = await db.collection("proxies").findOne({ _id: new ObjectId(id) })
    if (!existingProxy) {
      return NextResponse.json({ error: "Proxy not found" }, { status: 404 })
    }

    const effectiveCategory = normalizeProxyCategory(updates.category || existingProxy.category)

    const allowedUpdates: Record<string, any> = {}
    if (updates.ip !== undefined) allowedUpdates.ip = updates.ip
    if (updates.port !== undefined) allowedUpdates.port = updates.port
    if (updates.username !== undefined) allowedUpdates.username = updates.username
    if (updates.password !== undefined) allowedUpdates.password = updates.password
    if (updates.isActive !== undefined) allowedUpdates.isActive = updates.isActive
    if (updates.category !== undefined) {
      allowedUpdates.category = effectiveCategory
    }

    if (effectiveCategory === "fb_marketplace") {
      if (updates.maxUsage !== undefined) {
        allowedUpdates.maxUsage = Math.max(1, Number(updates.maxUsage) || 5)
      }
    } else {
      // Residential and Static ISP proxies are strictly private (1 user only)
      allowedUpdates.maxUsage = 1
    }
    if (updates.protocol !== undefined && ["http", "socks5", "both"].includes(updates.protocol)) {
      allowedUpdates.protocol = updates.protocol
    }
    if (updates.city !== undefined) allowedUpdates.city = updates.city
    if (updates.state !== undefined) allowedUpdates.state = updates.state
    if (updates.planDuration !== undefined) allowedUpdates.planDuration = updates.planDuration
    if (updates.validityDays !== undefined) allowedUpdates.validityDays = Number(updates.validityDays)
    if (updates.expiresAt !== undefined) {
      const expiryDate = new Date(updates.expiresAt)
      const now = new Date()
      allowedUpdates.expiresAt = expiryDate
      if (expiryDate <= now) {
        allowedUpdates.status = "expired"
      } else if (allowedUpdates.status !== "dead") {
        allowedUpdates.status = "available"
      }
    }
    if (updates.status !== undefined && ["available", "expired", "dead"].includes(updates.status)) {
      allowedUpdates.status = updates.status
    }

    await db.collection("proxies").updateOne({ _id: new ObjectId(id) }, { $set: allowedUpdates })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden" || error.message?.includes("vercel resources exceeded")) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Proxy update error:", error)
    return NextResponse.json({ error: "Failed to update proxy" }, { status: 500 })
  }
}
