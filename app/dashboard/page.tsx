import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { DashboardTabs } from "@/components/dashboard-tabs"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { WhatsappModal } from "@/components/whatsapp-modal"

export default async function DashboardPage() {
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
    console.error("Dashboard session error:", err)
  }

  if (!session) {
    redirect("/login")
  }

  let platformSettings
  try {
    platformSettings = await getPlatformSettings()
  } catch (err: any) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err.digest === "DYNAMIC_SERVER_USAGE" || err.digest?.startsWith?.("NEXT_"))
    ) {
      throw err
    }
    console.error("Dashboard platform settings error:", err)
    platformSettings = {
      disableProxyPurchase: false,
      disableMpesaDeposits: false,
      disableEmailPurchase: false,
      disableUserRegistration: false,
      maintenanceMode: false,
      companyName: "Bambi Proxy",
      companyLogoUrl: "/logo-light.png",
      showWhatsappModal: false,
      whatsappGroupUrl: "",
    }
  }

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
