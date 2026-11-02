import Link from "next/link"
import { getSession } from "@/lib/auth"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"
import { Shield } from "lucide-react"

export const metadata = {
  title: "Refund Policy | Bambi Proxy",
  description:
    "Official Bambi Proxy Refund Policy covering Facebook Marketplace 3-hour replacement, Section 2 & 3 residential and static ISP proxies, automatic 2-hour offline refunds, and manual 5-hour refund claims.",
}

export default async function RefundPolicyPage() {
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
  }

  const user = session?.user
    ? { email: session.user.email, name: session.user.name || "", role: session.user.role }
    : null

  const policySections = (
    <div className="w-full text-slate-600 dark:text-slate-300 text-sm space-y-6 sm:space-y-8 leading-relaxed">
      {/* 1. Section 1 Refund Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          1. Section 1 Refund Policy (Facebook Marketplace Proxy Buyers)
        </h2>
        <p className="font-medium text-slate-800 dark:text-slate-200">
          Applicable to Facebook Marketplace proxy buyers.
        </p>
        <p>
          All premium residential proxies purchased for Facebook Marketplace listing activities will be eligible
          for replacement after <strong>three (3) hours</strong> from the time of purchase.
        </p>
        <p>
          Our platform automatically tracks each proxy&apos;s exact purchase time and displays when it becomes
          eligible for replacement. Customers can view their proxy details, purchase history, and real-time
          replacement eligibility directly through their{" "}
          <Link href="/dashboard" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
            Customer Dashboard
          </Link>
          .
        </p>
        <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-slate-800 dark:text-slate-200">
          <strong>Important:</strong> This three-hour replacement policy applies specifically to premium
          residential proxies purchased for Facebook Marketplace activities.
        </div>
      </section>

      {/* 2. Section 2 and Section 3 Refund Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          2. Section 2 and Section 3 Refund Policy
        </h2>
        <p>Applicable to Section 2 and Section 3 proxy categories:</p>
        <ul className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-300 font-medium">
          <li>
            <strong>Section 2:</strong> Premium Residential Proxies
          </li>
          <li>
            <strong>Section 3:</strong> Static Residential / ISP Proxies
          </li>
        </ul>
      </section>

      {/* 3. Proxy Validity and Connection Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          3. Proxy Validity and Connection Policy
        </h2>
        <p>
          When a customer purchases a proxy, the assigned port will remain open for <strong>24 hours</strong> (or
          the designated Static ISP lease term). However, Bambi Proxy does not guarantee an uninterrupted
          connection throughout the entire 24-hour period.
        </p>
      </section>

      {/* 4. Automatic Refund Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">4. Automatic Refund Policy</h2>
        <p>
          A refund is available if a purchased proxy goes offline within <strong>two (2) hours</strong> after
          purchase.
        </p>
        <p className="font-semibold text-slate-900 dark:text-white">Refund procedure:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>Log in to the customer dashboard.</li>
          <li>Open your active proxies / purchase history section.</li>
          <li>Select the affected proxy.</li>
          <li>
            Click the <strong>Refund</strong> button.
          </li>
          <li>The system will automatically verify whether the proxy is offline.</li>
          <li>
            If the proxy is confirmed offline, the refund will be credited immediately to your Bambi Proxy account
            balance.
          </li>
        </ol>
      </section>

      {/* 5. Manual Refund Requests */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">5. Manual Refund Requests</h2>
        <p>
          If a proxy does not work and the automatic <strong>Refund</strong> button is unavailable, customers must
          submit a support ticket. Customers can:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Click the <strong>Claim Bad Proxy</strong> button on the proxy card, or
          </li>
          <li>Select the affected proxy through the Support Tickets section, and</li>
          <li>Create a refund ticket with the relevant proxy details.</li>
        </ul>
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300">
          <strong>Important:</strong> All refund tickets must be created within <strong>five (5) hours</strong> after
          purchase.
        </div>
      </section>

      {/* 6. Refund Limitations */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">6. Refund Limitations</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Only one refund ticket is allowed per proxy.</li>
          <li>Customers cannot receive two refunds for the same proxy.</li>
          <li>
            Customers should use the <strong>Exclude Used Proxies</strong> filter during checkout to avoid
            repurchasing the same proxy.
          </li>
          <li>
            Customers should not purchase the same proxy again if they have previously reported problems with it.
          </li>
        </ul>
      </section>

      {/* 7. Non-refundable Conditions */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">7. Non-Refundable Conditions</h2>
        <p>Refunds will not be approved for the following reasons:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>High fraud score or high risk score.</li>
          <li>Open ports detected.</li>
          <li>Low anonymity score.</li>
          <li>Blacklisted proxy IP address.</li>
          <li>Proxy blocked on a specific website.</li>
          <li>Accidental automatic renewal.</li>
        </ul>
      </section>

      {/* 8. Refund Rejection Conditions */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">8. Refund Rejection Conditions</h2>
        <p>Bambi Proxy will decline refund requests if:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>The support ticket is created more than five (5) hours after purchase.</li>
          <li>No proxy is selected in the refund ticket.</li>
          <li>
            The support ticket subject is not marked <strong>Refund</strong>.
          </li>
          <li>
            The request is submitted through Messenger instead of the official support ticket system.
          </li>
          <li>A refund has already been issued for the same proxy.</li>
        </ul>
      </section>

      {/* 9. Refund Processing */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">9. Refund Processing</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            All approved refunds will be credited exclusively to the customer&apos;s Bambi Proxy account balance.
          </li>
          <li>Refunds will not be sent directly to the original payment method.</li>
          <li>Bambi Proxy reserves the right to review customer refund activities.</li>
          <li>
            Accounts suspected of dishonest or fraudulent refund claims may be restricted or suspended.
          </li>
        </ul>
      </section>
    </div>
  )

  if (user) {
    return (
      <DashboardLayoutClient user={user}>
        <div className="space-y-4 sm:space-y-5 w-full">
          {/* Dashboard-Style Header Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 transition-all shadow-xs">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
                <Shield className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                    Official Rules
                  </span>
                  <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                    Refund &amp; Replacement Policy
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                  3-hour Facebook Marketplace replacement, 2-hour offline auto-refund, and 5-hour bad proxy claims.
                </p>
              </div>
            </div>
          </div>

          {policySections}
        </div>
      </DashboardLayoutClient>
    )
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-10 lg:px-16 w-full">
        <div className="w-full space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">
              Official Refund &amp; Replacement Rules
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">
              Refund Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Last Updated: October 31, 2026 &bull; Official Domain: bambiproxy.com
            </p>
          </div>

          {policySections}
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
