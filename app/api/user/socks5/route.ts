import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAuth, verifyPassword, type User } from "@/lib/auth"

export async function GET() {
  try {
    const user = await requireAuth()
    return NextResponse.json({
      success: true,
      socks5Username: user.socks5Username || "",
      socks5Password: user.socks5Password || "",
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to load SOCKS5 settings" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await request.json()
    const username = (body.socks5Username || "").trim()
    const password = (body.socks5Password || "").trim()

    if ((username && !password) || (!username && password)) {
      return NextResponse.json(
        { error: "Provide both a SOCKS5 username and password, or leave both blank to disable." },
        { status: 400 }
      )
    }

    if (username && password) {
      if (username.length < 3 || username.length > 32 || !/^[A-Za-z0-9._-]+$/.test(username)) {
        return NextResponse.json(
          { error: "SOCKS5 username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens." },
          { status: 400 }
        )
      }

      if (password.length < 4 || password.length > 64 || /\s/.test(password)) {
        return NextResponse.json(
          { error: "SOCKS5 password must be 4–64 characters with no spaces." },
          { status: 400 }
        )
      }

      // Section 17 Security Notice: Never allow BAMBI PROXY account login credentials as SOCKS5 credentials
      if (username.toLowerCase() === user.email.toLowerCase()) {
        return NextResponse.json(
          { error: "Security Notice: Do not use your BAMBI PROXY account email as your SOCKS5 username." },
          { status: 400 }
        )
      }

      const matchesAccountPassword = await verifyPassword(password, user.password)
      if (matchesAccountPassword) {
        return NextResponse.json(
          {
            error:
              "Security Notice: Do not use your BAMBI PROXY account login password as your SOCKS5 proxy password.",
          },
          { status: 400 }
        )
      }
    }

    const db = await getDb()
    await db.collection<User>("users").updateOne(
      { _id: user._id },
      {
        $set: {
          socks5Username: username,
          socks5Password: password,
        },
      }
    )

    return NextResponse.json({
      success: true,
      socks5Username: username,
      socks5Password: password,
    })
  } catch (error: any) {
    if (error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[SOCKS5 Settings] Error:", error)
    return NextResponse.json({ error: "Failed to save SOCKS5 settings" }, { status: 500 })
  }
}

