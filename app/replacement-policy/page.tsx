import Link from "next/link"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Proxy Replacement Policy | Bambi Proxy",
  description:
    "Replacement eligibility rules for Bambi Proxy, including the 3-hour Facebook Marketplace residential proxy replacement policy, 2-hour automatic offline refunds, and 5-hour bad proxy claims.",
  alternates: { canonical: "https://bambiproxy.com/replacement-policy" },
}

export default function ReplacementPolicyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">
              Quality Assurance &amp; Eligibility
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">
              Proxy Replacement Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Last Updated: October 31, 2026 &bull; Official Domain: bambiproxy.com
            </p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-8 leading-relaxed">
            <section className="space-y-3 p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                1. Facebook Marketplace 3-Hour Replacement Policy (Section 1)
              </h2>
              <p>
                All premium residential proxies purchased for <strong>Facebook Marketplace</strong> listing activities
                are eligible for replacement after <strong>three (3) hours</strong> from the exact time of purchase.
              </p>
              <p>
                Your{" "}
                <Link href="/dashboard" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
                  Customer Dashboard
                </Link>{" "}
                automatically tracks each proxy&apos;s purchase timestamp and displays a live replacement eligibility
                indicator alongside your proxy details and purchase history.
              </p>
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-slate-800 dark:text-slate-200">
                <strong>Important:</strong> This three-hour replacement policy applies specifically to premium
                residential proxies purchased for Facebook Marketplace activities.
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                2. Offline Verification &amp; Bad Proxy Claims (Sections 2 &amp; 3)
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Within 2 Hours of Purchase (Automatic Offline Refund):</strong> Select the affected proxy in
                  your dashboard and click <strong>Refund</strong>. Our system automatically checks whether the proxy
                  port is offline and credits your Bambi Proxy wallet balance immediately upon confirmation.
                </li>
                <li>
                  <strong>Within 5 Hours of Purchase (Manual Claim Bad Proxy):</strong> If a proxy does not work and the
                  automatic Refund button is unavailable, click <strong>Claim Bad Proxy</strong> on the proxy card (or
                  select the proxy in Support Tickets with Subject marked <strong>Refund</strong>) within five (5) hours
                  of purchase.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                3. Exclude Used Proxies &amp; Claim Rules
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Only one replacement or refund ticket may be submitted per proxy.</li>
                <li>
                  Always keep the <strong>Exclude Used Proxies</strong> option enabled when ordering so you do not
                  repurchase an IP you have previously used or reported.
                </li>
                <li>
                  Requests submitted via Messenger, without a selected proxy, without Subject marked{" "}
                  <strong>Refund</strong>, or more than five (5) hours after purchase will be declined.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                4. Non-Eligible Replacement &amp; Refund Conditions
              </h2>
              <p>Replacements and refunds are not provided for:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>High fraud score or high risk score on third-party lookup databases.</li>
                <li>Open ports detected or low anonymity score flags.</li>
                <li>Blacklisted proxy IP address or blocks imposed by a specific target website.</li>
                <li>Accidental automatic renewal.</li>
              </ul>
              <p className="pt-2">
                For full refund terms, please review our{" "}
                <Link
                  href="/refund-policy"
                  className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline"
                >
                  Official Refund Policy
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
