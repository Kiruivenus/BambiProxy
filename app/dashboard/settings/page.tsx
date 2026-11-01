import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { SettingsProfileForm } from "@/components/settings-profile-form"
import { SettingsSocks5Form } from "@/components/settings-socks5-form"
import { SettingsPasswordForm } from "@/components/settings-password-form"
import { CircleUser, ShieldCheck, Wallet, ReceiptText, LifeBuoy, ArrowUpRight, CheckCircle2 } from "lucide-react"
import Link from "next/link"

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

  const initial = (user.name || user.email || "U").charAt(0).toUpperCase()
  const isAdmin = user.role === "admin" || user.role === "superadmin"

  return (
    <DashboardLayoutClient user={user}>
      <div className="space-y-4 sm:space-y-6 w-full max-w-7xl mx-auto">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 transition-all shadow-xs">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
              <CircleUser className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                Profile &amp; Account Settings
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                Manage your user profile, configure dedicated SOCKS5 proxy authentication, and update security credentials.
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Responsive Desktop Grid / 1-Column Smartphone Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left Column: Account Profile Overview & Shortcuts (lg: 4 cols) */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
            {/* Identity Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-5 sm:p-6 text-center space-y-4 shadow-xs">
              <div className="relative mx-auto w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#245BDB] via-[#2E90FA] to-emerald-400 p-0.5 shadow-md shadow-blue-500/20">
                <div className="w-full h-full rounded-[14px] bg-white dark:bg-[#141519] flex items-center justify-center">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    {initial}
                  </span>
                </div>
                <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-emerald-500 border-2 border-white dark:border-[#141519] flex items-center justify-center text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
              </div>

              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                  {user.name || user.email.split("@")[0]}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E95A2] truncate mt-0.5">
                  {user.email}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  isAdmin
                    ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                }`}>
                  {isAdmin ? "Administrator" : "Verified Customer"}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <ShieldCheck className="h-3 w-3" />
                  SOCKS5 Ready
                </span>
              </div>

              <div className="border-t border-slate-100 dark:border-[#22252C] pt-4 space-y-2 text-xs text-left">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Account ID:</span>
                  <span className="font-mono font-bold text-[11px] text-slate-900 dark:text-white truncate max-w-[150px]">
                    {session.user._id.toString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Auth Type:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {session.user.googleId ? "Google & Password" : "Email & Password"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Status:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Navigation Shortcuts */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 space-y-2 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block px-2">
                Quick Jump Links
              </span>
              <div className="space-y-1">
                <Link
                  href="/topup"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#181A20] transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-500" />
                    Proxy Wallet &amp; Top Up
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                <Link
                  href="/dashboard/orders"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#181A20] transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
                >
                  <span className="flex items-center gap-2">
                    <ReceiptText className="h-4 w-4 text-blue-500" />
                    Order History &amp; Receipts
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                <Link
                  href="/support"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#181A20] transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
                >
                  <span className="flex items-center gap-2">
                    <LifeBuoy className="h-4 w-4 text-amber-500" />
                    Support Center &amp; Tickets
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Settings Forms (lg: 8 cols) */}
          <div className="lg:col-span-8 xl:col-span-8 space-y-5">
            <SettingsProfileForm user={{ email: user.email, name: user.name }} />
            <SettingsSocks5Form />
            <SettingsPasswordForm />
          </div>
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
