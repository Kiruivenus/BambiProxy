import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { SettingsProfileForm } from "@/components/settings-profile-form"
import { SettingsSocks5Form } from "@/components/settings-socks5-form"
import { SettingsPasswordForm } from "@/components/settings-password-form"
import { CircleUser } from "lucide-react"

export const metadata = {
  title: "Account Settings — Bambi Proxy",
  description: "Manage your personal information, SOCKS5 Login:Password, and security preferences.",
}

export default async function SettingsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto w-full">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
          <div className="flex items-start gap-3 sm:gap-3.5">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
              <CircleUser className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-[#2E90FA]/12 text-[#2E90FA] border border-[#2E90FA]/25 shrink-0">
                  Bambi Proxy
                </span>
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                  Profile &amp; Account Settings
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                Manage your user profile, configure dedicated SOCKS5 Login:Password proxy authentication, and update security credentials.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 sm:space-y-4">
          <SettingsProfileForm user={{ email: user.email, name: user.name }} />
          <SettingsSocks5Form />
          <SettingsPasswordForm />
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
