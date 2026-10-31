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
      <div className="space-y-3 sm:space-y-4">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
          <div className="flex items-start gap-3 sm:gap-3.5">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
              <Wallet className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-[#2E90FA]/12 text-[#2E90FA] border border-[#2E90FA]/25 shrink-0">
                  Bambi Proxy
                </span>
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                  Proxy Wallet &amp; Instant Top Up
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                Add funds instantly via automated M-Pesa STK push or Litecoin, monitor your balance, and view all audit transactions.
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
