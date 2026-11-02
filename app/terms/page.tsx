import Link from "next/link"
import { getSession } from "@/lib/auth"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"
import { FileText } from "lucide-react"

export const metadata = {
  title: "Terms & Conditions and Account Policy | Bambi Proxy",
  description:
    "Official Bambi Proxy Terms and Conditions, Prohibited Activities, Account Ownership Notice, Account Policy, and SOCKS5 Authentication Policy.",
}

export default async function TermsPage() {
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

  const termsSections = (
    <div className="w-full text-slate-600 dark:text-slate-300 text-sm space-y-6 sm:space-y-8 leading-relaxed">
      {/* 1. Main Section */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">1. General Agreement</h2>
        <p>
          By accessing, purchasing, or using any services provided by <strong>Bambi Proxy</strong>, you
          acknowledge that you have read, understood, and agreed to comply with our Terms and Conditions,{" "}
          <Link href="/privacy" className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline">
            Privacy Policy
          </Link>
          ,{" "}
          <Link
            href="/refund-policy"
            className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline"
          >
            Refund Policy
          </Link>
          , and Account Policy.
        </p>
        <p>
          All customers must accept these rules before using Bambi Proxy services and review and accept any
          updated terms whenever changes are made.
        </p>
        <p className="font-semibold text-slate-900 dark:text-white">
          Bambi Proxy reserves the right to suspend or terminate accounts that violate these policies.
        </p>
      </section>

      {/* 2. Proxy Validity & Connection Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          2. Proxy Validity and Connection Policy
        </h2>
        <p>
          When a customer purchases a proxy, the assigned port will remain open for <strong>24 hours</strong> (or
          the selected Static ISP lease duration). However, Bambi Proxy does not guarantee an uninterrupted
          connection throughout the entire 24-hour period.
        </p>
        <p>
          Customers can use an unlimited number of threads from <strong>one authorized IP address</strong>.
          Connecting to the same proxy from multiple unauthorized IP addresses is prohibited, and proxies used in
          violation of this rule may be disabled without a refund, subject to applicable law.
        </p>
      </section>

      {/* 3. Prohibited Activities */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">3. Prohibited Activities</h2>
        <p>The following activities are strictly prohibited:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Sharing proxy servers publicly in ways that allow unauthorized access or usage.</li>
          <li>Using software that grants unauthorized third parties access to purchased proxies.</li>
          <li>
            Using proxies for spam or activities that may result in Spamhaus blacklisting (SMTP ports are closed
            across all Bambi Proxy servers).
          </li>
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

      {/* 4. Important Account Ownership Notice */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          4. Important Account Ownership Notice
        </h2>
        <p>
          Customers may share their accounts with individuals they trust. However, if multiple individuals claim
          ownership of the same account, <strong>Bambi Proxy</strong> will recognize the individual who made the{" "}
          <strong>earliest verified transaction</strong> on that account as the rightful owner, subject to
          additional security verification.
        </p>
      </section>

      {/* 5. Account Policy */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">5. Account Policy</h2>
        <p>Customers are responsible for maintaining the security of their Bambi Proxy accounts:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Users must keep their login credentials confidential and must not publish them publicly.</li>
          <li>Customers should never disclose sensitive cryptocurrency wallet information or private keys.</li>
          <li>
            To reset an account password with support assistance, customers must contact Bambi Proxy support
            through our official Telegram or WhatsApp support channels and provide the requested account
            verification information (or use our encrypted email verification reset flow).
          </li>
          <li>
            Bambi Proxy does not provide technical support for accounts that have been sold or transferred to
            unauthorized third parties.
          </li>
          <li>
            Transferred or resold accounts may be suspended or permanently blocked without a refund, subject to
            applicable law.
          </li>
          <li>Customers are strongly advised not to purchase Bambi Proxy accounts from third parties.</li>
          <li>
            Every customer should register and activate their account independently to ensure account ownership
            and access to support services.
          </li>
        </ol>
      </section>

      {/* 6. SOCKS5 Login and Password Authentication */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          6. SOCKS5 Login and Password Authentication Policy
        </h2>
        <p>
          Bambi Proxy allows customers to purchase and use proxies secured with SOCKS5 username and password
          authentication. Authenticated proxies use the following format:
        </p>
        <pre className="p-3 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#181D29] font-mono text-xs text-[#245BDB] dark:text-[#3B82F6]">
          Bambi:Bambi@12.34.56.78:12345
        </pre>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>
            <strong>Username:</strong> Bambi
          </li>
          <li>
            <strong>Password:</strong> Bambi
          </li>
          <li>
            <strong>Proxy IP Address:</strong> 12.34.56.78
          </li>
          <li>
            <strong>Proxy Port:</strong> 12345
          </li>
        </ul>
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 space-y-1.5 mt-3">
          <p className="font-bold uppercase tracking-wider">Important Security Notice</p>
          <p>
            Do <strong>not</strong> use your Bambi Proxy account login credentials as your SOCKS5 proxy
            authentication credentials. Once SOCKS5 authentication is activated, all applicable purchased proxies
            will require the configured username and password, and connections without valid credentials will be
            rejected.
          </p>
        </div>
      </section>

      {/* 7. Acceptance of Service Policies */}
      <section className="space-y-3 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          7. Acceptance of Bambi Proxy Service Policies
        </h2>
        <p>
          By registering an account, purchasing proxies, or accessing Bambi Proxy services, customers confirm
          their acceptance of the following:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 font-medium text-slate-800 dark:text-slate-200">
          <li>Bambi Proxy Terms and Conditions</li>
          <li>Bambi Proxy Privacy Policy</li>
          <li>Bambi Proxy Account Policy</li>
          <li>Bambi Proxy Proxy Usage Rules</li>
          <li>Bambi Proxy SOCKS5 Authentication Policy</li>
        </ul>
        <p>
          Bambi Proxy reserves the right to update or modify these policies when necessary. Customers will be
          required to review and accept updated policies before continuing to use the services when material
          changes are introduced.
        </p>
      </section>

      {/* Independent Disclaimer */}
      <section className="space-y-3">
        <p className="bg-white dark:bg-black p-4 rounded-xl border border-slate-200 dark:border-[#181D29] text-xs text-slate-700 dark:text-slate-300">
          <strong>Independent Service Notice:</strong> Bambi Proxy (bambiproxy.com) is an independent provider of
          proxy network infrastructure and is not affiliated with, endorsed by, or sponsored by Meta Platforms,
          Inc., Facebook, Instagram, WhatsApp, Google, or any third-party platform.
        </p>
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
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-500/20">
                <FileText className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20 shrink-0">
                    Official Agreement
                  </span>
                  <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                    Terms &amp; Conditions and Account Policy
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                  Prohibited activities, single-IP thread rules, account ownership, and service policies.
                </p>
              </div>
            </div>
          </div>

          {termsSections}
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
              Official Service Agreement
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">
              Terms &amp; Conditions and Account Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Last Updated: October 31, 2026 &bull; Official Domain: bambiproxy.com
            </p>
          </div>

          {termsSections}
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
