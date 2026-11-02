import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Header } from "@/components/header"
import { AdminDashboard } from "@/components/admin/admin-dashboard"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import Link from "next/link"
import { LayoutDashboard } from "lucide-react"

export default async function AdminPage() {
  try {
    const user = await requireAdmin()
    const platformSettings = await getPlatformSettings()

    return (
      <div className="min-h-screen bg-white dark:bg-black">
        <Header user={{ email: user.email, name: user.name, role: user.role }} />

        <main className="w-full px-3 sm:px-5 md:px-6 pt-20 pb-12 transition-all">
          <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div>
              <h1 className="font-sans font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
                Bambi Proxy — Admin Console
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                Manage Residential & Static ISP inventory, pricing, M-Pesa & Litecoin payments, tickets, and platform controls.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 border border-slate-300 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors w-fit shrink-0"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Customer Workspace</span>
            </Link>
          </div>

          <AdminDashboard platformSettings={platformSettings} />
        </main>
      </div>
    )
  } catch {
    redirect("/login")
  }
}
