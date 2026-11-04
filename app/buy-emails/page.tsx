import { getSession } from "@/lib/auth"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { EmailPurchaseForm } from "@/components/email-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { redirect } from "next/navigation"
import { Mail } from "lucide-react"

export const metadata = {
  title: "Buy Aged & Verified Email Accounts | Bambi Proxy",
  description: "Purchase premium verified email accounts with instant automated delivery. High inbox rates and enterprise domain authority.",
  alternates: { canonical: "https://bambiproxy.com/buy-emails" },
  openGraph: {
    title: "Buy Verified Email Accounts | Bambi Proxy",
    description: "Purchase premium verified email accounts with instant automated delivery.",
    url: "https://bambiproxy.com/buy-emails",
    type: "website",
  },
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
      <div className="space-y-4 sm:space-y-5 w-full">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 transition-all shadow-xs">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/25">
              <Mail className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                Buy Email Accounts
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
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
