import { getSession } from "@/lib/auth"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { EmailPurchaseForm } from "@/components/email-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { redirect } from "next/navigation"
import { Mail } from "lucide-react"

export const metadata = {
  title: "Buy Emails | Bambi Proxy",
  description: "Purchase premium email accounts from Bambi Proxy",
}

export default async function BuyEmailsPage() {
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
      <div className="space-y-4 sm:space-y-5 max-w-2xl mx-auto">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
          <div className="flex items-center gap-3 sm:gap-3.5">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Mail className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                  Bambi Proxy
                </span>
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                  Buy Email Accounts
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                Select your preferred email domain and purchase premium, high-trust accounts for your business operations.
              </p>
            </div>
          </div>
        </div>

        <div>
          {platformSettings.disableEmailPurchase ? (
            <ServicePaused serviceName="Email Purchase" />
          ) : (
            <EmailPurchaseForm />
          )}
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
