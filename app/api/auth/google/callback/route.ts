import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ObjectId } from "mongodb"
import crypto from "crypto"
import { getDb } from "@/lib/mongodb"
import { createSession, hashPassword, type User } from "@/lib/auth"

interface GoogleTokenResponse {
  access_token?: string
  id_token?: string
  error?: string
  error_description?: string
}

interface GoogleUserInfo {
  sub: string
  email?: string
  email_verified?: boolean
  name?: string
  given_name?: string
}

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const mode = cookieStore.get("google_oauth_mode")?.value === "register" ? "register" : "login"
  const fallbackPage = mode === "register" ? "/register" : "/login"

  const redirectWithError = (message: string) => {
    const url = new URL(fallbackPage, request.nextUrl.origin)
    url.searchParams.set("error", message)
    return NextResponse.redirect(url)
  }

  try {
    const oauthError = request.nextUrl.searchParams.get("error")
    if (oauthError) {
      return redirectWithError("Google sign-in was cancelled.")
    }

    const code = request.nextUrl.searchParams.get("code")
    const state = request.nextUrl.searchParams.get("state")
    const savedState = cookieStore.get("google_oauth_state")?.value

    cookieStore.delete("google_oauth_state")
    cookieStore.delete("google_oauth_mode")

    if (!code || !state || !savedState || state !== savedState) {
      return redirectWithError("Invalid Google authentication state. Please try again.")
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET
    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI || `${request.nextUrl.origin}/api/auth/google/callback`

    if (!clientId || !clientSecret) {
      return redirectWithError("Google Sign-In credentials are missing on the server.")
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    })

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse
    if (!tokenRes.ok || !tokenData.access_token) {
      return redirectWithError("Failed to verify Google authorization code.")
    }

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })

    const profile = (await profileRes.json()) as GoogleUserInfo
    if (!profileRes.ok || !profile.email || profile.email_verified === false) {
      return redirectWithError("Could not retrieve a verified email from Google.")
    }

    const normalizedEmail = profile.email.toLowerCase().trim()
    const db = await getDb()

    const { checkSubscription, SUBSCRIPTION_ERROR } = await import("@/lib/subscription")
    const isActive = await checkSubscription()

    let user = await db.collection<User>("users").findOne({ email: normalizedEmail })

    if (user) {
      if (user.isBanned) {
        return redirectWithError("Your account has been suspended. Please contact support.")
      }

      if (!isActive && user.role !== "superadmin") {
        return redirectWithError(SUBSCRIPTION_ERROR)
      }

      if (!user.googleId && profile.sub) {
        await db
          .collection<User>("users")
          .updateOne({ _id: user._id }, { $set: { googleId: profile.sub } })
      }
    } else {
      if (!isActive) {
        return redirectWithError(SUBSCRIPTION_ERROR)
      }

      const { getPlatformSettings } = await import("@/app/admin/platform-actions")
      const platformSettings = await getPlatformSettings()
      if (platformSettings.disableUserRegistration) {
        return redirectWithError("Registration is currently closed.")
      }

      const randomPassword = await hashPassword(crypto.randomBytes(32).toString("hex"))
      const displayName =
        profile.name?.trim() || profile.given_name?.trim() || normalizedEmail.split("@")[0]

      const newUser: User = {
        _id: new ObjectId(),
        email: normalizedEmail,
        password: randomPassword,
        name: displayName,
        googleId: profile.sub,
        role: "user",
        balance: 0,
        isBanned: false,
        acceptedPoliciesAt: new Date(),
        createdAt: new Date(),
      }

      await db.collection<User>("users").insertOne(newUser)
      user = newUser
    }

    await createSession(user._id)

    const destination =
      user.role === "admin" || user.role === "superadmin" ? "/admin" : "/dashboard"

    return NextResponse.redirect(new URL(destination, request.nextUrl.origin))
  } catch (error) {
    console.error("Google OAuth callback error:", error)
    return redirectWithError("Google authentication failed. Please try again.")
  }
}

