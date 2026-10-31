import Link from "next/link"
import { Wrench } from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"

export const metadata = {
  title: "Maintenance | Bambi Proxy",
  description: "We are currently performing scheduled maintenance. We'll be back shortly.",
}

export default async function MaintenancePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md text-center space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <div className="flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/15 border-4 border-amber-500/25">
            <Wrench className="h-10 w-10 text-amber-500" />
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="font-sans font-extrabold text-3xl text-slate-900 dark:text-white tracking-tight">
            Under Maintenance
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-base max-w-sm mx-auto leading-relaxed">
            We&apos;re performing scheduled maintenance to improve your experience.
            We&apos;ll be back online shortly. Thank you for your patience!
          </p>
        </div>

        <div className="bg-white dark:bg-[#0B0D12] rounded-2xl border border-slate-200 dark:border-[#181D29] shadow-sm p-5">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Maintenance in progress
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 ml-5 text-left">
            All services will resume shortly. Your data and account are safe.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#245BDB] dark:text-[#3B82F6] hover:underline transition-colors"
        >
          ← Back to Homepage
        </Link>
      </div>
    </div>
  )
}
