import { NextResponse } from "next/server"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const settings = await getPlatformSettings()
    return NextResponse.json(
      {
        success: true,
        enabled: settings.showWhatsappModal ?? false,
        dailyLimit: settings.communityModalDailyLimit ?? 1,
        links: {
          whatsapp: settings.whatsappGroupUrl || "",
          telegram: settings.telegramChannelUrl || "https://t.me/bambiproxy",
          facebook: settings.facebookPageUrl || "https://facebook.com/bambiproxy",
          instagram: settings.instagramProfileUrl || "https://instagram.com/bambiproxy",
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    )
  } catch (error: any) {
    console.error("Failed to fetch community settings:", error)
    return NextResponse.json(
      {
        success: false,
        enabled: false,
        links: {
          whatsapp: "",
          telegram: "https://t.me/bambiproxy",
          facebook: "https://facebook.com/bambiproxy",
          instagram: "https://instagram.com/bambiproxy",
        },
      },
      { status: 500 }
    )
  }
}

