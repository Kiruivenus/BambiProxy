import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { createSession, type User } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json()

    if (!email || !code) {
      return NextResponse.json({ error: "Email and verification code are required" }, { status: 400 })
    }

    const cleanCode = String(code).trim()
    const db = await getDb()

    const user = await db.collection<User>("users").findOne({ email: email.toLowerCase().trim() })
    if (!user) {
      return NextResponse.json({ error: "User account not found" }, { status: 404 })
    }

    if (user.isBanned) {
      return NextResponse.json({ error: "Your account has been suspended. Please contact support." }, { status: 403 })
    }

    if (!user.twoFactorEnabled) {
      // 2FA not enabled, create session directly
      await createSession(user._id)
      return NextResponse.json({
        success: true,
        user: { email: user.email, name: user.name, role: user.role },
      })
    }

    // Validate 2FA code
    if (!user.twoFactorCode || user.twoFactorCode !== cleanCode) {
      return NextResponse.json({ error: "Invalid verification code. Please check your email and try again." }, { status: 400 })
    }

    // Validate expiration
    if (!user.twoFactorExpires || new Date(user.twoFactorExpires) < new Date()) {
      return NextResponse.json({ error: "Verification code has expired. Please request a new code." }, { status: 400 })
    }

    // Subscription check
    const { checkSubscription, SUBSCRIPTION_ERROR } = await import("@/lib/subscription")
    const isActive = await checkSubscription()
    if (!isActive && user.role !== "superadmin") {
      return NextResponse.json({ error: SUBSCRIPTION_ERROR }, { status: 403 })
    }

    // Clear verification code after successful use
    await db.collection<User>("users").updateOne(
      { _id: user._id },
      {
        $unset: {
          twoFactorCode: "",
          twoFactorExpires: "",
        },
      }
    )

    // Issue session
    await createSession(user._id)

    return NextResponse.json({
      success: true,
      user: { email: user.email, name: user.name, role: user.role },
    })
  } catch (error) {
    console.error("2FA verification error:", error)
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 500 })
  }
}

