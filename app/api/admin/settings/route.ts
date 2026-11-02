import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/auth"
import { getPlatformSettings, updatePlatformSettings } from "@/app/admin/platform-actions"

export async function GET() {
  try {
    await requireAdmin()
    const settings = await getPlatformSettings()
    return NextResponse.json({ success: true, settings })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Failed to fetch admin settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const result = await updatePlatformSettings(body)
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Failed to update settings" }, { status: 400 })
    }
    const settings = await getPlatformSettings()
    return NextResponse.json({ success: true, message: result.message, settings })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Failed to update admin settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}

