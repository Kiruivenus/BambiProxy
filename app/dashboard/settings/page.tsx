import { getSession, type User } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { SettingsProfileForm } from "@/components/settings-profile-form"
import { SettingsTwoFactorForm } from "@/components/settings-two-factor-form"
import { SettingsPasswordForm } from "@/components/settings-password-form"
import { ShieldCheck, ShieldAlert, Wallet, ReceiptText, LifeBuoy, ArrowUpRight, CheckCircle2, Phone, Globe } from "lucide-react"
import Link from "next/link"

export const metadata = {
  title: "Account Settings — Bambi Proxy",
  description: "Manage your personal information, two-factor authentication, and security preferences.",
}

function getInitials(name?: string, email?: string): string {
  const cleanName = (name || "").trim()
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return cleanName.slice(0, 2).toUpperCase()
  }
  if (email) {
    const localPart = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "")
    return localPart.slice(0, 2).toUpperCase() || "U"
  }
  return "U"
}

export default async function SettingsPage() {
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
    console.error("Settings session error:", err)
  }

  if (!session) {
    redirect("/login")
  }

  // Fetch fresh user data from DB for phone, country, and twoFactorEnabled
  let dbUser: User | null = null
  try {
    const db = await getDb()
    dbUser = await db.collection<User>("users").findOne({ _id: session.user._id })
  } catch (err: any) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err.digest === "DYNAMIC_SERVER_USAGE" || err.digest?.startsWith?.("NEXT_"))
    ) {
      throw err
    }
    console.error("Error fetching db user in settings:", err)
  }

  const user = {
    email: session.user.email,
    name: dbUser?.name || session.user.name || "",
    role: dbUser?.role || session.user.role,
    phone: dbUser?.phone || "",
    country: dbUser?.country || "",
    twoFactorEnabled: !!dbUser?.twoFactorEnabled,
  }

  const initials = getInitials(user.name, user.email)
  const isAdmin = user.role === "admin" || user.role === "superadmin"

  return (
    <DashboardLayoutClient user={{ email: user.email, name: user.name, role: user.role }}>
      <div className="space-y-4 sm:space-y-5 w-full">
        {/* 2-Column Responsive Desktop Grid / 1-Column Smartphone Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* Left Column: Account Profile Overview & Shortcuts (lg: 4 cols) */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
            {/* Identity Card with Circular Avatar */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-5 sm:p-6 text-center space-y-4 shadow-xs">
              {/* Circular Avatar with Name Initials */}
              <div className="relative mx-auto w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#245BDB] via-[#1D74F2] to-[#155EEF] p-1 shadow-lg shadow-blue-500/20 select-none">
                <div className="w-full h-full rounded-full bg-white dark:bg-black flex items-center justify-center">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-wider">
                    {initials}
                  </span>
                </div>
                <div
                  className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-emerald-500 border-2 border-white dark:border-black flex items-center justify-center text-white shadow-sm"
                  title="Active Account"
                >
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

              {/* Badges: Admin / Verified + 2FA Status */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    isAdmin
                      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  }`}
                >
                  {isAdmin ? "Administrator" : "Verified Customer"}
                </span>

                {user.twoFactorEnabled ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/20">
                    <ShieldCheck className="h-3 w-3" />
                    <span>2FA Active</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800">
                    <ShieldAlert className="h-3 w-3" />
                    <span>2FA Off</span>
                  </span>
                )}
              </div>

              {/* Account Details Table */}
              <div className="border-t border-slate-100 dark:border-[#22252C] pt-4 space-y-2.5 text-xs text-left">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Account ID:</span>
                  <span className="font-mono font-bold text-[11px] text-slate-900 dark:text-white truncate max-w-[150px]">
                    {session.user._id.toString()}
                  </span>
                </div>

                {user.phone ? (
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-[#8E95A2] flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      Phone:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[150px]">
                      {user.phone}
                    </span>
                  </div>
                ) : null}

                {user.country ? (
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-[#8E95A2] flex items-center gap-1">
                      <Globe className="h-3 w-3" />
                      Country:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[150px]">
                      {user.country}
                    </span>
                  </div>
                ) : null}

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
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 space-y-2 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block px-2">
                Quick Jump Links
              </span>
              <div className="space-y-1">
                <Link
                  href="/topup"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-500" />
                    Proxy Wallet &amp; Top Up
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                <Link
                  href="/dashboard/orders"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
                >
                  <span className="flex items-center gap-2">
                    <ReceiptText className="h-4 w-4 text-blue-500" />
                    Order History &amp; Receipts
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                <Link
                  href="/support"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 group"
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

          {/* Right Column: Settings Forms (Personal Info, 2FA, Password) */}
          <div className="lg:col-span-8 xl:col-span-8 space-y-4 sm:space-y-5">
            <SettingsProfileForm
              user={{
                email: user.email,
                name: user.name,
                phone: user.phone,
                country: user.country,
              }}
            />
            <SettingsTwoFactorForm
              user={{
                email: user.email,
                twoFactorEnabled: user.twoFactorEnabled,
              }}
            />
            <SettingsPasswordForm />
          </div>
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
