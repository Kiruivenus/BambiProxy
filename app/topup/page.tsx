import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { WalletHub } from "@/components/wallet-hub"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"

export const metadata = {
  title: "Proxy Wallet | Bambi Proxy",
  description: "Manage your funds, view deposit records, and recharge balance",
}

export default async function TopUpPage() {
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
    console.error("TopUp session error:", err)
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
    console.error("TopUp platform settings error:", err)
    platformSettings = {
      disableMpesaDeposits: false,
      maintenanceMode: false,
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

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="w-full">
        {platformSettings.disableMpesaDeposits ? (
          <div className="w-full pt-2">
            <ServicePaused serviceName="M-Pesa Deposits" />
          </div>
        ) : (
          <WalletHub currentBalance={session.user.balance || 0} />
        )}
      </div>
    </DashboardLayoutClient>
  )
}
