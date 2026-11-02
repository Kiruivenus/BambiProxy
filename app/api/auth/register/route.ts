import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { hashPassword, createSession, type User } from "@/lib/auth"
import { ObjectId } from "mongodb"
import { sendRegistrationVerificationEmail } from "@/lib/mail"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, confirmPassword, name, acceptedPolicies, code } = body

    // 1. Subscription check
    const { checkSubscription, SUBSCRIPTION_ERROR } = await import("@/lib/subscription")
    const isActive = await checkSubscription()
    if (!isActive) {
      return NextResponse.json({ error: SUBSCRIPTION_ERROR }, { status: 403 })
    }

    // 2. Platform settings: check if registration is disabled
    const { getPlatformSettings } = await import("@/app/admin/platform-actions")
    const platformSettings = await getPlatformSettings()
    if (platformSettings.disableUserRegistration) {
      return NextResponse.json({ error: "Registration is currently closed." }, { status: 403 })
    }

    const cleanEmail = String(email || "").toLowerCase().trim()
    if (!cleanEmail) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 })
    }

    const db = await getDb()

    // IF code is provided, this is the verification step
    if (code) {
      const cleanCode = String(code).trim()
      const pending = await db.collection("pending_registrations").findOne({ email: cleanEmail })
      if (!pending) {
        return NextResponse.json(
          { error: "No pending registration found for this email. Please submit your details again." },
          { status: 404 }
        )
      }

      if (pending.code !== cleanCode) {
        return NextResponse.json(
          { error: "Invalid verification code. Please check your email and try again." },
          { status: 400 }
        )
      }

      if (!pending.expiresAt || new Date(pending.expiresAt) < new Date()) {
        return NextResponse.json(
          { error: "Verification code has expired. Please click 'Resend' to receive a new code." },
          { status: 400 }
        )
      }

      const existingUser = await db.collection<User>("users").findOne({ email: cleanEmail })
      if (existingUser) {
        await db.collection("pending_registrations").deleteOne({ _id: pending._id })
        return NextResponse.json(
          { error: "An account with this email is already registered. Please log in." },
          { status: 400 }
        )
      }

      const now = new Date()
      const user: User = {
        _id: new ObjectId(),
        email: cleanEmail,
        password: pending.password,
        name: pending.name,
        role: "user",
        balance: 0,
        isBanned: false,
        emailVerified: true,
        acceptedPoliciesAt: pending.acceptedPoliciesAt || now,
        createdAt: now,
      }

      await db.collection<User>("users").insertOne(user)
      await db.collection("pending_registrations").deleteOne({ _id: pending._id })
      await createSession(user._id)

      return NextResponse.json({
        success: true,
        user: { email: user.email, name: user.name, role: user.role },
      })
    }

    // INITIAL STEP: Validate registration fields and send code to email
    if (!password || !name) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 })
    }

    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 })
    }

    if (!acceptedPolicies) {
      return NextResponse.json(
        { error: "You must accept the Bambi Proxy Terms, Refund Policy, and Privacy Policy." },
        { status: 400 }
      )
    }

    const existingUser = await db.collection<User>("users").findOne({ email: cleanEmail })
    if (existingUser) {
      return NextResponse.json(
        { error: "Email is already registered. Please log in instead." },
        { status: 400 }
      )
    }

    const hashedPassword = await hashPassword(password)
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
    const now = new Date()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes validity

    await db.collection("pending_registrations").updateOne(
      { email: cleanEmail },
      {
        $set: {
          email: cleanEmail,
          password: hashedPassword,
          name: name.trim(),
          code: verificationCode,
          expiresAt,
          acceptedPoliciesAt: now,
          createdAt: now,
        },
      },
      { upsert: true }
    )

    try {
      await sendRegistrationVerificationEmail(cleanEmail, verificationCode, name.trim())
    } catch (mailErr) {
      console.error("Failed to send registration verification email:", mailErr)
    }

    return NextResponse.json({
      success: true,
      requiresVerification: true,
      email: cleanEmail,
      message: "A 6-digit verification code has been sent to your email.",
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 })
  }
}
