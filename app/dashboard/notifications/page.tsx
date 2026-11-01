import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { NotificationsManager } from "@/components/notifications-manager"

export const metadata = {
  title: "Notifications | Bambi Proxy",
  description: "View and manage your account and system notifications",
}

export default async function NotificationsPage() {
  let session = null
  try {
    session = await getSession()
  } catch (err: any) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err.digest === "DYNAMIC_SERVER_USAGE" || err.digest?.startsWith?.("NEXT_"))
    ) {
      throw err
    }
    console.error("Notifications session error:", err)
  }

  if (!session) {
    redirect("/login")
  }

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="w-full max-w-5xl mx-auto py-2 sm:py-4">
        <NotificationsManager />
      </div>
    </DashboardLayoutClient>
  )
}
