import type { NextRequest } from "next/server"

export function getRedirectUri(request: NextRequest): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim()
  if (configured) {
    return configured
  }

  // Detect forwarded protocol & host for reverse proxies (Vercel, Cloudflare, Nginx, Hostinger)
  const forwardedHost = request.headers.get("x-forwarded-host")
  const forwardedProto = request.headers.get("x-forwarded-proto")

  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.includes("localhost") ? "http" : "https")
    return `${proto}://${forwardedHost}/api/auth/google/callback`
  }

  return `${request.nextUrl.origin}/api/auth/google/callback`
}
