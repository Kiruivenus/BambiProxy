import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { type User } from "@/lib/auth"
import { sendTwoFactorCodeEmail } from "@/lib/mail"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const db = await getDb()
    const user = await db.collection<User>("users").findOne({ email: email.toLowerCase().trim() })

    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }

    if (!user.twoFactorEnabled) {
      return NextResponse.json({ error: "Two-factor authentication is not active on this account." }, { status: 400 })
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    await db.collection<User>("users").updateOne(
      { _id: user._id },
      {
        $set: {
          twoFactorCode: code,
          twoFactorExpires: expiresAt,
        },
      }
    )

    await sendTwoFactorCodeEmail(user.email, code, user.name)

    return NextResponse.json({
      success: true,
      message: "A new 6-digit verification code has been sent to your email.",
    })
  } catch (error) {
    console.error("Resend 2FA error:", error)
    return NextResponse.json({ error: "Failed to resend verification code" }, { status: 500 })
  }
}

