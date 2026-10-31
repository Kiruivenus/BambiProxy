import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { SettingsProfileForm } from "@/components/settings-profile-form"
import { SettingsSocks5Form } from "@/components/settings-socks5-form"
import { SettingsPasswordForm } from "@/components/settings-password-form"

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
      <div className="max-w-4xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="font-sans font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
            Profile &amp; Account Settings
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 text-xs sm:text-[13px] mt-1.5">
            Manage your profile details, SOCKS5 Login:Password authentication, and account security.
          </p>
        </div>

        <div className="space-y-6">
          <SettingsProfileForm user={{ email: user.email, name: user.name }} />
          <SettingsSocks5Form />
          <SettingsPasswordForm />
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
