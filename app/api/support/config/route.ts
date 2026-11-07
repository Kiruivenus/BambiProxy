import { NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import { ObjectId } from "mongodb"
import type { SupportConfig } from "@/lib/types"

export async function GET() {
  try {
    const db = await getDb()
    const config = await db.collection<SupportConfig>("supportConfig").findOne({})

    const safeConfig: SupportConfig = config || {
      _id: new ObjectId(),
      whatsappNumber: "",
      whatsappGroup: "",
      telegramAgent: "",
      telegramGroup: "",
      updatedAt: new Date(),
    }

    return NextResponse.json(
      { config: safeConfig },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    )
  } catch (error) {
    console.error("Failed to fetch support config:", error)
    return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || (session.user.role !== "admin" && session.user.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const db = await getDb()

    await db.collection("supportConfig").updateOne(
      {},
      {
        $set: {
          whatsappNumber: body.whatsappNumber || "",
          whatsappGroup: body.whatsappGroup || "",
          telegramAgent: body.telegramAgent || "",
          telegramGroup: body.telegramGroup || "",
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to update support config:", error)
    return NextResponse.json({ error: "Failed to update config" }, { status: 500 })
  }
}
