import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { WalletHub } from "@/components/wallet-hub"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { Wallet } from "lucide-react"

export const metadata = {
  title: "Proxy Wallet | Bambi Proxy",
  description: "Manage your funds, view deposit records, and recharge balance",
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
      <div className="space-y-4 sm:space-y-5 w-full max-w-7xl mx-auto">
        {/* Top Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-5 transition-all shadow-xs">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
              <Wallet className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                Proxy Wallet
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Recharge balance via automated M-Pesa STK push or Cryptocurrency, review deposit records, and audit transactions.
              </p>
            </div>
          </div>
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
