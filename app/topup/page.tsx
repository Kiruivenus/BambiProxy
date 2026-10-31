import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { WalletHub } from "@/components/wallet-hub"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { Wallet } from "lucide-react"

export const metadata = {
  title: "Wallet Hub | Bambi Proxy",
  description: "Manage your funds, view transaction history, and top up balance",
}

export default async function TopUpPage() {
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

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-100/50 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/30 shadow-2xs">
            <Wallet className="h-3.5 w-3.5" strokeWidth={2} />
            <span>My Personal Wallet</span>
          </div>
          <h1 className="font-sans font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight text-center">
            Wallet Hub &amp; Payments
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 text-xs sm:text-[13px] max-w-md text-center">
            Add funds instantly via M-Pesa, view transaction details and manage balance.
          </p>
        </div>

        <div>
          {platformSettings.disableMpesaDeposits ? (
            <ServicePaused serviceName="M-Pesa Deposits" />
          ) : (
            <WalletHub currentBalance={session.user.balance || 0} />
          )}
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
