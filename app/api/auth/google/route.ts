import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import crypto from "crypto"

export function getRedirectUri(request: NextRequest): string {
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim()
  if (configured) {
    return configured
  }

  // Detect forwarded protocol & host for reverse proxies (Vercel, Cloudflare, Nginx)
  const forwardedHost = request.headers.get("x-forwarded-host")
  const forwardedProto = request.headers.get("x-forwarded-proto")

  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.includes("localhost") ? "http" : "https")
    return `${proto}://${forwardedHost}/api/auth/google/callback`
  }

  return `${request.nextUrl.origin}/api/auth/google/callback`
}

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("mode") === "register" ? "register" : "login"
  const fallbackPage = mode === "register" ? "/register" : "/login"

  const rawClientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""
  const clientId = rawClientId.trim()
  const rawSecret = process.env.GOOGLE_CLIENT_SECRET || ""
  const clientSecret = rawSecret.trim()

  const isConfigured =
    Boolean(clientId) &&
    Boolean(clientSecret) &&
    !clientId.includes("your_google_client_id") &&
    !clientId.startsWith("TODO")

  if (!isConfigured) {
    const errorUrl = new URL(fallbackPage, request.nextUrl.origin)
    errorUrl.searchParams.set(
      "error",
      "Google Sign-In is not configured yet. Add your GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the .env file."
    )
    return NextResponse.redirect(errorUrl)
  }

  const state = crypto.randomBytes(24).toString("hex")
  const redirectUri = getRedirectUri(request)

  const isHttps =
    request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https"

  const cookieStore = await cookies()
  const expires = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes expiry

  cookieStore.set("google_oauth_state", state, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    expires,
    path: "/",
  })

  cookieStore.set("google_oauth_mode", mode, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    expires,
    path: "/",
  })

  // Store the exact redirectUri used so token exchange uses the exact same one
  cookieStore.set("google_oauth_redirect_uri", redirectUri, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    expires,
    path: "/",
  })

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  googleAuthUrl.searchParams.set("client_id", clientId)
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri)
  googleAuthUrl.searchParams.set("response_type", "code")
  googleAuthUrl.searchParams.set("scope", "openid email profile")
  googleAuthUrl.searchParams.set("state", state)
  googleAuthUrl.searchParams.set("prompt", "select_account")
  googleAuthUrl.searchParams.set("access_type", "offline")

  return NextResponse.redirect(googleAuthUrl.toString())
}
