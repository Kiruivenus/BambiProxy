import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { createSession, type User } from "@/lib/auth"
import { ObjectId } from "mongodb"

export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json()

    if (!email || !code) {
      return NextResponse.json({ error: "Email and verification code are required." }, { status: 400 })
    }

    const cleanCode = String(code).trim()
    const cleanEmail = String(email).toLowerCase().trim()
    const db = await getDb()

    const pending = await db.collection("pending_registrations").findOne({ email: cleanEmail })
    if (!pending) {
      return NextResponse.json(
        { error: "No pending registration found for this email. Please submit your registration details again." },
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

    // Double check user doesn't exist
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
  } catch (error) {
    console.error("Register verification error:", error)
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 500 })
  }
}

