import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { DashboardTabs } from "@/components/dashboard-tabs"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { WhatsappModal } from "@/components/whatsapp-modal"

export default async function DashboardPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  const platformSettings = await getPlatformSettings()

  // Maintenance mode redirect for non-admins
  if (
    platformSettings.maintenanceMode &&
    session.user.role !== "admin" &&
    session.user.role !== "superadmin"
  ) {
    redirect("/maintenance")
  }

  return (
    <DashboardLayoutClient user={{ email: session.user.email, name: session.user.name, role: session.user.role }}>
      <div>
        <WhatsappModal 
          show={platformSettings.showWhatsappModal} 
          whatsappUrl={platformSettings.whatsappGroupUrl} 
        />
        <DashboardTabs />
      </div>
    </DashboardLayoutClient>
  )
}
