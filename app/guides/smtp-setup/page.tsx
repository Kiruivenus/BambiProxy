import { getSession } from '@/lib/auth'
import { DashboardLayoutClient } from '@/components/dashboard-layout-client'
import { PublicNavBar } from '@/components/public-navbar'
import { SMTPSetupContent } from './smtp-setup-content'
import { Mail } from 'lucide-react'

export const metadata = {
  title: "SMTP Setup & Email Configuration Guide | Bambi Proxy",
  description: "Complete walkthrough on configuring transactional SMTP relay and Resend API for reliable email delivery on Bambi Proxy.",
  alternates: { canonical: "https://bambiproxy.com/guides/smtp-setup" },
  openGraph: {
    title: "SMTP Setup Guide | Bambi Proxy",
    description: "Walkthrough on configuring SMTP email dispatch on Bambi Proxy.",
    url: "https://bambiproxy.com/guides/smtp-setup",
    type: "article",
  },
}

export default async function SMTPSetupGuidePage() {
  const session = await getSession()
  const user = session?.user ? { email: session.user.email, name: session.user.name, role: session.user.role } : null

  if (user) {
    return (
      <DashboardLayoutClient user={user}>
        <div className="space-y-4 sm:space-y-5 w-full">
          {/* Dashboard-Style Header Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-4.5 transition-all">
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
                    SMTP Configuration Guide
                  </h1>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                  Step-by-step instructions to configure SMTP credentials, Node.js, and Next.js applications.
                </p>
              </div>
            </div>
          </div>
          <SMTPSetupContent isEmbedded={true} />
        </div>
      </DashboardLayoutClient>
    )
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col">
      <PublicNavBar mode="landing" />
      <main className="flex-1 container mx-auto px-4 pt-28 pb-16">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold font-sans tracking-tight text-slate-900 dark:text-white">SMTP Setup Guide</h1>
          <p className="mt-2 text-lg text-slate-500 dark:text-zinc-400">
            Configure email sending for your application
          </p>
        </div>
        <div className="max-w-4xl mx-auto">
          <SMTPSetupContent isEmbedded={false} />
        </div>
      </main>
    </div>
  )
}
