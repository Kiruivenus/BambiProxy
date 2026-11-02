import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin, type User } from "@/lib/auth"
import { ObjectId } from "mongodb"

export async function GET() {
  try {
    await requireAdmin()
    const db = await getDb()

    const users = await db.collection<User>("users").find({}).sort({ createdAt: -1 }).toArray()

    return NextResponse.json({
      users: users.map((u) => ({
        id: u._id.toString(),
        email: u.email,
        name: u.name,
        role: u.role || "user",
        balance: typeof u.balance === "number" ? u.balance : 0,
        isBanned: Boolean(u.isBanned),
        isSuspended: Boolean(u.isSuspended),
        status: u.isBanned ? "banned" : u.isSuspended ? "suspended" : "active",
        createdAt: u.createdAt,
      })),
    })
  } catch (error) {
    console.error("Fetch users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { userId, action } = body

    if (!userId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const db = await getDb()
    const targetUser = await db.collection<User>("users").findOne({ _id: new ObjectId(userId) })
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const isSelf = admin._id.toString() === userId

    // Protect against self ban/suspension/demotion
    if (isSelf && (action === "ban" || action === "suspend")) {
      return NextResponse.json({ error: "You cannot ban or suspend your own account." }, { status: 400 })
    }

    if (action === "ban") {
      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { isBanned: true, isSuspended: false } }
      )
      // Terminate all sessions for banned user
      await db.collection("sessions").deleteMany({ userId: new ObjectId(userId) })
    } else if (action === "unban") {
      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { isBanned: false } }
      )
    } else if (action === "suspend") {
      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { isSuspended: true, isBanned: false } }
      )
      // Terminate all sessions for suspended user
      await db.collection("sessions").deleteMany({ userId: new ObjectId(userId) })
    } else if (action === "unsuspend") {
      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { isSuspended: false } }
      )
    } else if (action === "changeRole") {
      const { role } = body
      if (!role || !["user", "admin", "superadmin"].includes(role)) {
        return NextResponse.json({ error: "Invalid role specified" }, { status: 400 })
      }
      if (isSelf && role !== admin.role) {
        return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 })
      }
      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { role } }
      )
    } else if (action === "adjustBalance") {
      const { type, amount, note } = body
      const parsedAmount = Math.abs(Number(amount))

      if (isNaN(parsedAmount) || parsedAmount < 0) {
        return NextResponse.json({ error: "Invalid adjustment amount" }, { status: 400 })
      }

      const currentBalance = typeof targetUser.balance === "number" ? targetUser.balance : 0
      let newBalance = currentBalance
      let delta = 0

      if (type === "add") {
        delta = parsedAmount
        newBalance = currentBalance + parsedAmount
      } else if (type === "deduct") {
        delta = -parsedAmount
        newBalance = Math.max(0, currentBalance - parsedAmount)
      } else if (type === "set") {
        delta = parsedAmount - currentBalance
        newBalance = parsedAmount
      } else {
        return NextResponse.json({ error: "Invalid adjustment type" }, { status: 400 })
      }

      await db.collection<User>("users").updateOne(
        { _id: new ObjectId(userId) },
        { $set: { balance: newBalance } }
      )

      // Record adjustment transaction for financial audit
      await db.collection("adjustments").insertOne({
        userId: new ObjectId(userId),
        oldBalance: currentBalance,
        newBalance,
        amount: delta,
        note: note || `Admin balance adjustment (${delta >= 0 ? "+" : "-"}KES ${Math.abs(delta).toLocaleString()})`,
        adminEmail: admin.email,
        createdAt: new Date(),
        reference: `ADJ-${Date.now().toString(36).toUpperCase()}`,
      })
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 })
    }

    const updated = await db.collection<User>("users").findOne({ _id: new ObjectId(userId) })

    return NextResponse.json({
      success: true,
      user: updated
        ? {
            id: updated._id.toString(),
            email: updated.email,
            name: updated.name,
            role: updated.role,
            balance: typeof updated.balance === "number" ? updated.balance : 0,
            isBanned: Boolean(updated.isBanned),
            isSuspended: Boolean(updated.isSuspended),
            status: updated.isBanned ? "banned" : updated.isSuspended ? "suspended" : "active",
            createdAt: updated.createdAt,
          }
        : null,
    })
  } catch (error) {
    console.error("Update user error:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}
