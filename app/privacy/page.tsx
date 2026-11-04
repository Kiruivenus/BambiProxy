import Link from "next/link"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Privacy Policy | Bambi Proxy",
  description: "Official Bambi Proxy Privacy Policy covering traffic privacy, account data, and payment records.",
  alternates: { canonical: "https://bambiproxy.com/privacy" },
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">
              Customer Privacy &amp; Data Protection
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Last Updated: October 31, 2026 &bull; Official Domain: bambiproxy.com
            </p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <p className="text-base font-medium text-slate-800 dark:text-slate-200">
              Bambi Proxy respects customer privacy and is committed to protecting account information.
            </p>

            <section className="space-y-4 p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Core Privacy Commitments</h2>
              <ol className="list-decimal pl-5 space-y-3">
                <li>
                  We do <strong>not</strong> routinely log customer browsing traffic or the contents of connections made
                  through our proxies.
                </li>
                <li>
                  We collect only the information necessary to operate our services, maintain accounts, process
                  payments, and provide customer support.
                </li>
                <li>
                  Bambi Proxy reserves the right to investigate and monitor suspicious connections when activities
                  prohibited by our service rules are detected, subject to applicable laws.
                </li>
                <li>
                  We do <strong>not</strong> sell customer information to third parties. Information may be disclosed
                  when legally required or when necessary to operate our services securely.
                </li>
                <li>
                  Cryptocurrency wallet addresses, transaction records, M-Pesa payment references, and billing history
                  associated with customer accounts may be retained for payment verification, accounting, security, and
                  dispute resolution.
                </li>
              </ol>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Authentication &amp; Session Security
              </h2>
              <p>
                We use HTTP-only encrypted session cookies strictly necessary for customer authentication, account
                protection, and remembering interface preferences. Customers are responsible for keeping their login
                credentials confidential and should never disclose private keys or sensitive wallet credentials.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Policy Acceptance &amp; Updates</h2>
              <p>
                By registering an account, purchasing proxies, or accessing Bambi Proxy services, you confirm your
                acceptance of our{" "}
                <Link href="/terms" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
                  Terms and Conditions
                </Link>
                , Privacy Policy, Account Policy,{" "}
                <Link
                  href="/acceptable-use"
                  className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline"
                >
                  Proxy Usage Rules
                </Link>
                , and SOCKS5 Authentication Policy. Bambi Proxy reserves the right to update these policies when
                necessary.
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
