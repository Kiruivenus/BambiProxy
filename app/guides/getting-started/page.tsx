import { getSession } from '@/lib/auth'
import { DashboardLayoutClient } from '@/components/dashboard-layout-client'
import { PublicNavBar } from '@/components/public-navbar'
import { GettingStartedContent } from './getting-started-content'
import { Compass } from 'lucide-react'

export const metadata = {
  title: "Getting Started with Bambi Proxy | Quick Setup & Configuration Guide",
  description: "Complete step-by-step guide on how to buy, configure, and connect Bambi Proxy residential and static ISP endpoints in browsers, bots, and tools.",
  alternates: { canonical: "https://bambiproxy.com/guides/getting-started" },
  openGraph: {
    title: "Getting Started with Bambi Proxy | Setup Guide",
    description: "Step-by-step guide to configuring and deploying Bambi Proxy endpoints.",
    url: "https://bambiproxy.com/guides/getting-started",
    type: "article",
  },
}

export default async function GettingStartedPage() {
  const session = await getSession()
  const user = session?.user ? { email: session.user.email, name: session.user.name, role: session.user.role } : null

  if (user) {
    return (
      <DashboardLayoutClient user={user}>
        <div className="space-y-4 sm:space-y-5 w-full">
          {/* Dashboard-Style Header Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-4.5 transition-all">
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Compass className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                    Bambi Proxy
                  </span>
                  <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                    Getting Started Guide
                  </h1>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                  Step-by-step instructions to purchase proxies, configure SOCKS5 credentials, and deploy endpoints.
                </p>
              </div>
            </div>
          </div>
          <GettingStartedContent user={user} isEmbedded={true} />
        </div>
      </DashboardLayoutClient>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavBar mode="landing" />
      <main className="flex-1 container mx-auto px-4 pt-28 pb-16">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold font-sans tracking-tight text-slate-900 dark:text-white">Getting Started with Bambi Proxy</h1>
          <p className="mt-2 text-lg text-slate-500 dark:text-zinc-400">
            Your complete guide to purchasing proxies and emails
          </p>
        </div>
        <div className="max-w-4xl mx-auto">
          <GettingStartedContent user={user} isEmbedded={false} />
        </div>
      </main>
    </div>
  )
}
