import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { verifyPassword, createSession, type User } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const db = await getDb()

    const user = await db.collection<User>("users").findOne({ email: email.toLowerCase() })
    if (!user) {
      return NextResponse.json({ error: "User not found. Please register." }, { status: 404 })
    }

    if (user.isBanned) {
      return NextResponse.json({ error: "Your account has been banned. Please contact support." }, { status: 403 })
    }

    if (user.isSuspended) {
      return NextResponse.json({ error: "Your account has been temporarily suspended. Please contact support." }, { status: 403 })
    }

    const isValid = await verifyPassword(password, user.password)
    if (!isValid) {
      return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 })
    }

    // Subscription check (Only Superadmin is exempt from the login block)
    const { checkSubscription, SUBSCRIPTION_ERROR } = await import("@/lib/subscription")
    const isActive = await checkSubscription()
    if (!isActive && user.role !== "superadmin") {
      return NextResponse.json({ error: SUBSCRIPTION_ERROR }, { status: 403 })
    }

    // 2FA check: when activated, send code to email and require verification
    if (user.twoFactorEnabled) {
      const code = Math.floor(100000 + Math.random() * 900000).toString()
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

      await db.collection<User>("users").updateOne(
        { _id: user._id },
        {
          $set: {
            twoFactorCode: code,
            twoFactorExpires: expiresAt,
          },
        }
      )

      try {
        const { sendTwoFactorCodeEmail } = await import("@/lib/mail")
        await sendTwoFactorCodeEmail(user.email, code, user.name)
      } catch (mailErr) {
        console.error("Failed to send 2FA verification email:", mailErr)
      }

      return NextResponse.json({
        requires2FA: true,
        email: user.email,
        message: "A 6-digit verification code has been sent to your email.",
      })
    }

    // When 2FA is deactivated, just login directly
    await createSession(user._id)

    return NextResponse.json({
      success: true,
      user: { email: user.email, name: user.name, role: user.role },
    })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
