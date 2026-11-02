import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { requireAdmin } from "@/lib/auth"

export async function GET() {
  try {
    await requireAdmin()

    const db = await getDb()
    const orders = await db.collection("orders").aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "userDetails"
        }
      },
      {
        $unwind: {
          path: "$userDetails",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $sort: { createdAt: -1 }
      }
    ]).toArray()

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o._id.toString(),
        userId: o.userId ? o.userId.toString() : "",
        userEmail: o.userDetails?.email || "Unknown User",
        country: o.country,
        duration: o.duration,
        price: o.price,
        paymentMethod: o.paymentMethod || (o.phoneNumber ? "mpesa" : "balance"),
        phoneNumber: o.phoneNumber || o.userDetails?.phone || o.userDetails?.phoneNumber || "",
        mpesaReceiptNumber: o.mpesaReceiptNumber || "",
        status: o.status,
        failureReason: o.failureReason,
        createdAt: o.createdAt,
        paidAt: o.paidAt,
      })),
    })
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden" || error.message.includes("vercel resources exceeded")) {
      return NextResponse.json({ error: error.message }, { status: error.message === "Unauthorized" ? 401 : 403 })
    }
    console.error("Admin orders fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 })
  }
}
