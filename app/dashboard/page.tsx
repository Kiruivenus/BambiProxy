import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { DashboardTabs } from "@/components/dashboard-tabs"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { ConnectWithBambiModal } from "@/components/connect-with-bambi-modal"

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
      telegramChannelUrl: "https://t.me/bambiproxy",
      facebookPageUrl: "https://facebook.com/bambiproxy",
      instagramProfileUrl: "https://instagram.com/bambiproxy",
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

  const communityLinks = {
    whatsapp: platformSettings.whatsappGroupUrl || "",
    telegram: platformSettings.telegramChannelUrl || "https://t.me/bambiproxy",
    facebook: platformSettings.facebookPageUrl || "https://facebook.com/bambiproxy",
    instagram: platformSettings.instagramProfileUrl || "https://instagram.com/bambiproxy",
  }

  return (
    <DashboardLayoutClient user={{ email: session.user.email, name: session.user.name, role: session.user.role }}>
      <div className="space-y-4">
        <ConnectWithBambiModal 
          show={platformSettings.showWhatsappModal} 
          links={communityLinks} 
        />
        <DashboardTabs
          communitySettings={{
            enabled: platformSettings.showWhatsappModal,
            links: communityLinks,
          }}
        />
      </div>
    </DashboardLayoutClient>
  )
}
