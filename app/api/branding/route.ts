import { type NextRequest, NextResponse } from "next/server"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export const revalidate = 600

export async function GET(_req: NextRequest) {
  const settings = await getPlatformSettings()
  return NextResponse.json(
    {
      companyName: settings.companyName,
      companyLogoUrl: settings.companyLogoUrl,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
      },
    }
  )
}
