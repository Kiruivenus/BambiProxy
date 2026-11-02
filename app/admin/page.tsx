import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Header } from "@/components/header"
import { AdminDashboard } from "@/components/admin/admin-dashboard"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export default async function AdminPage() {
  try {
    const user = await requireAdmin()
    const platformSettings = await getPlatformSettings()

    return (
      <div className="min-h-screen bg-white dark:bg-black">
        <Header user={{ email: user.email, name: user.name, role: user.role }} />
        <div className="pt-16">
          <AdminDashboard platformSettings={platformSettings} />
        </div>
      </div>
    )
  } catch {
    redirect("/login")
  }
}
