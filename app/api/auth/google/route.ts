import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import crypto from "crypto"

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("mode") === "register" ? "register" : "login"
  const fallbackPage = mode === "register" ? "/register" : "/login"

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  if (!clientId) {
    const errorUrl = new URL(fallbackPage, request.nextUrl.origin)
    errorUrl.searchParams.set(
      "error",
      "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env."
    )
    return NextResponse.redirect(errorUrl)
  }

  const state = crypto.randomBytes(24).toString("hex")
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${request.nextUrl.origin}/api/auth/google/callback`

  const cookieStore = await cookies()
  const expires = new Date(Date.now() + 10 * 60 * 1000)

  cookieStore.set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires,
    path: "/",
  })

  cookieStore.set("google_oauth_mode", mode, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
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

  return NextResponse.redirect(googleAuthUrl.toString())
}

