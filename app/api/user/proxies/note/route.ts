import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { requireAuth } from "@/lib/auth"
import type { ProxyPurchase } from "@/lib/types"

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const { purchaseId, note } = body

    if (!purchaseId || !ObjectId.isValid(purchaseId)) {
      return NextResponse.json({ error: "Invalid proxy purchase ID." }, { status: 400 })
    }

    const cleanNote = typeof note === "string" ? note.trim().slice(0, 500) : ""

    const db = await getDb()
    const res = await db.collection<ProxyPurchase>("purchases").updateOne(
      { _id: new ObjectId(purchaseId), userId: user._id },
      { $set: { note: cleanNote } }
    )

    if (res.matchedCount === 0) {
      return NextResponse.json({ error: "Proxy record not found." }, { status: 404 })
    }

    return NextResponse.json({ success: true, note: cleanNote })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 })
  }
}

