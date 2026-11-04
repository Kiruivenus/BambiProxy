import Link from "next/link"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Proxy Usage Rules & Acceptable Use Policy | Bambi Proxy",
  description:
    "Official Bambi Proxy Proxy Usage Rules, Prohibited Activities, Single-IP Thread Rules, and SOCKS5 Security Standards.",
  alternates: { canonical: "https://bambiproxy.com/acceptable-use" },
}

export default function AcceptableUsePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">
              Network Usage Rules
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">
              Proxy Usage Rules &amp; Acceptable Use Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Last Updated: October 31, 2026 &bull; Official Domain: bambiproxy.com
            </p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-8 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Compliance Requirement</h2>
              <p>
                By accessing, purchasing, or using any services provided by <strong>Bambi Proxy</strong>, you
                acknowledge that you have read, understood, and agreed to comply with our{" "}
                <Link href="/terms" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
                  Terms and Conditions
                </Link>
                ,{" "}
                <Link href="/privacy" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
                  Privacy Policy
                </Link>
                , and Account Policy. Bambi Proxy reserves the right to suspend or terminate accounts that violate these
                policies.
              </p>
            </section>

            <section className="space-y-3 p-6 rounded-2xl bg-red-500/5 border border-red-500/25">
              <h2 className="text-lg font-bold text-red-600 dark:text-red-400">2. Strictly Prohibited Activities</h2>
              <p className="text-slate-700 dark:text-slate-300">The following activities are strictly prohibited:</p>
              <ol className="list-decimal pl-5 space-y-2 text-slate-800 dark:text-slate-200 font-medium">
                <li>Sharing proxy servers publicly in ways that allow unauthorized access or usage.</li>
                <li>Using software that grants unauthorized third parties access to purchased proxies.</li>
                <li>Using proxies for spam or activities that may result in Spamhaus blacklisting.</li>
                <li>
                  Attempting to hack Bambi Proxy systems or running unauthorized security scanners and
                  penetration-testing software.
                </li>
                <li>
                  Using proxy checkers, brute-force tools, port scanners, or similar software to attack Bambi Proxy
                  servers.
                </li>
              </ol>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                3. Concurrent Threads, Authorized IP &amp; Port Rules
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Unlimited Threads from One Authorized IP:</strong> Customers can use an unlimited number of
                  threads from one authorized IP address. Connecting to the same proxy from multiple unauthorized IP
                  addresses is prohibited; proxies used in violation of this rule may be disabled without a refund,
                  subject to applicable law.
                </li>
                <li>
                  <strong>SMTP Ports Closed:</strong> SMTP ports are closed across all Bambi Proxy servers to prevent
                  spam-related activities and IP blacklisting.
                </li>
                <li>
                  <strong>Avoid Untrusted Proxy Checkers:</strong> Customers must avoid untrusted third-party
                  proxy-checking websites and applications, which frequently expose proxy ports and credentials to
                  unauthorized users.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                4. SOCKS5 Authentication Security Rule
              </h2>
              <p>
                Bambi Proxy strongly recommends enabling SOCKS5 username and password authentication (`Login:Password`)
                in your Profile / Account Settings to protect your proxy endpoints against unauthorized access. Never
                reuse your Bambi Proxy account login password as your SOCKS5 proxy password.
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
