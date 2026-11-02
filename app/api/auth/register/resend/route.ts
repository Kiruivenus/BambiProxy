import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { sendRegistrationVerificationEmail } from "@/lib/mail"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 })
    }

    const cleanEmail = String(email).toLowerCase().trim()
    const db = await getDb()

    const pending = await db.collection("pending_registrations").findOne({ email: cleanEmail })
    if (!pending) {
      return NextResponse.json(
        { error: "No pending registration found for this email. Please fill out the registration form again." },
        { status: 404 }
      )
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    await db.collection("pending_registrations").updateOne(
      { _id: pending._id },
      {
        $set: {
          code,
          expiresAt,
        },
      }
    )

    await sendRegistrationVerificationEmail(pending.email, code, pending.name)

    return NextResponse.json({
      success: true,
      message: "A new 6-digit verification code has been sent to your email.",
    })
  } catch (error) {
    console.error("Resend register code error:", error)
    return NextResponse.json({ error: "Failed to resend verification code" }, { status: 500 })
  }
}

