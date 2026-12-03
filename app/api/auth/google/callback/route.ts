import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ObjectId } from "mongodb"
import crypto from "crypto"
import { getDb } from "@/lib/mongodb"
import { createSession, hashPassword, type User } from "@/lib/auth"
import { getRedirectUri } from "@/lib/google-oauth"
import { getPublicOrigin } from "@/lib/request-origin"

interface GoogleTokenResponse {
  access_token?: string
  id_token?: string
  token_type?: string
  expires_in?: number
  scope?: string
  error?: string
  error_description?: string
}

interface GoogleUserInfo {
  sub?: string
  id?: string
  email?: string
  email_verified?: boolean
  verified_email?: boolean
  name?: string
  given_name?: string
  family_name?: string
  picture?: string
}

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const savedMode = cookieStore.get("google_oauth_mode")?.value
  const mode = savedMode === "register" ? "register" : "login"
  const fallbackPage = mode === "register" ? "/register" : "/login"

  const publicOrigin = getPublicOrigin(request)

  const redirectWithError = (message: string) => {
    const url = new URL(fallbackPage, publicOrigin)
    url.searchParams.set("error", message)
    return NextResponse.redirect(url)
  }

  try {
    const oauthError = request.nextUrl.searchParams.get("error")
    if (oauthError) {
      console.warn("Google OAuth error param received:", oauthError)
      return redirectWithError("Google sign-in was cancelled or denied.")
    }

    const code = request.nextUrl.searchParams.get("code")
    const state = request.nextUrl.searchParams.get("state")
    const savedState = cookieStore.get("google_oauth_state")?.value
    const savedRedirectUri = cookieStore.get("google_oauth_redirect_uri")?.value

    // Clear one-time OAuth handshake cookies
    cookieStore.delete("google_oauth_state")
    cookieStore.delete("google_oauth_mode")
    cookieStore.delete("google_oauth_redirect_uri")

    if (!code) {
      return redirectWithError("Authorization code was missing from Google.")
    }

    if (!state || !savedState || state !== savedState) {
      console.warn("Google OAuth state mismatch:", { state, savedState })
      return redirectWithError("Invalid Google authentication session. Please try again.")
    }

    const rawClientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""
    const clientId = rawClientId.trim()
    const rawSecret = process.env.GOOGLE_CLIENT_SECRET || ""
    const clientSecret = rawSecret.trim()
    const redirectUri = savedRedirectUri || getRedirectUri(request)

    if (!clientId || !clientSecret) {
      return redirectWithError("Google Sign-In credentials are not configured in .env.")
    }

    // Exchange authorization code for tokens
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
      console.error("Google OAuth token exchange failed:", {
        status: tokenRes.status,
        error: tokenData.error,
        description: tokenData.error_description,
        redirectUriUsed: redirectUri,
      })
      const detail = tokenData.error_description ? `: ${tokenData.error_description}` : ""
      return redirectWithError(`Failed to verify Google authorization${detail}`)
    }

    // Retrieve user profile
    let profile: GoogleUserInfo = {}

    try {
      const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      })
      if (profileRes.ok) {
        profile = (await profileRes.json()) as GoogleUserInfo
      } else {
        console.warn("Google userinfo endpoint responded with status:", profileRes.status)
      }
    } catch (profileErr) {
      console.warn("Failed fetching userinfo endpoint, falling back to id_token:", profileErr)
    }

    // Fallback: parse id_token payload if email or sub is missing
    if ((!profile.email || !profile.sub) && tokenData.id_token) {
      try {
        const parts = tokenData.id_token.split(".")
        if (parts.length >= 2) {
          const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8")
          const payload = JSON.parse(payloadJson)
          profile.email = profile.email || payload.email
          profile.email_verified = profile.email_verified ?? payload.email_verified
          profile.sub = profile.sub || payload.sub
          profile.name = profile.name || payload.name
          profile.given_name = profile.given_name || payload.given_name
        }
      } catch (jwtErr) {
        console.warn("Could not decode id_token JWT:", jwtErr)
      }
    }

    const email = profile.email
    const isVerified = profile.email_verified ?? profile.verified_email ?? true

    if (!email || !isVerified) {
      return redirectWithError("Could not retrieve a verified email address from your Google account.")
    }

    const normalizedEmail = email.toLowerCase().trim()
    const db = await getDb()

    const { checkSubscription, SUBSCRIPTION_ERROR } = await import("@/lib/subscription")
    const isActive = await checkSubscription()

    let user = await db.collection<User>("users").findOne({ email: normalizedEmail })

    if (user) {
      if (user.isBanned) {
        return redirectWithError("Your account has been banned. Please contact support.")
      }
      if (user.isSuspended) {
        return redirectWithError("Your account has been temporarily suspended. Please contact support.")
      }

      if (!isActive && user.role !== "superadmin") {
        return redirectWithError(SUBSCRIPTION_ERROR)
      }

      // Link googleId if not linked yet
      const updateFields: Partial<User> = {}
      if (!user.googleId && profile.sub) {
        updateFields.googleId = profile.sub
      }
      if (!user.name && profile.name) {
        updateFields.name = profile.name.trim()
      }

      if (Object.keys(updateFields).length > 0) {
        await db.collection<User>("users").updateOne({ _id: user._id }, { $set: updateFields })
      }
    } else {
      if (!isActive) {
        return redirectWithError(SUBSCRIPTION_ERROR)
      }

      const { getPlatformSettings } = await import("@/app/admin/platform-actions")
      const platformSettings = await getPlatformSettings()
      if (platformSettings.disableUserRegistration) {
        return redirectWithError("New user registrations are currently disabled by administrator.")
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

    return NextResponse.redirect(new URL(destination, publicOrigin))
  } catch (error) {
    console.error("Google OAuth callback exception:", error)
    return redirectWithError("Google authentication failed unexpectedly. Please try again.")
  }
}
