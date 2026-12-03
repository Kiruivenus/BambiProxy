import type { NextRequest } from "next/server"
import { getPublicOrigin } from "@/lib/request-origin"

export function getRedirectUri(request: NextRequest): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim()
  if (configured) {
    return configured
  }

  return `${getPublicOrigin(request)}/api/auth/google/callback`
}
