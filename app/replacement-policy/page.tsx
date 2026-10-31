import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Proxy Replacement Policy | BAMBI PROXY",
  description: "Replacement guidelines and warranty procedures for BAMBI PROXY IP addresses.",
}

export default function ReplacementPolicyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Quality Assurance</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">Proxy Replacement Policy</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Last Updated: October 31, 2026</p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Pre-Delivery Quality Testing</h2>
              <p>
                Every proxy in the BAMBI PROXY inventory undergoes periodic automated testing for TCP handshake latency,
                HTTP response headers, and blacklist cleanliness prior to customer allocation.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Eligible Replacement Conditions</h2>
              <p>You may request an automated replacement if a proxy allocated to your account satisfies any of the following:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li><strong>Dead / Unresponsive IP:</strong> The proxy server refuses connections or times out on standard HTTP/SOCKS5 tests immediately upon allocation.</li>
                <li><strong>Location Mismatch:</strong> The allocated IP geolocation significantly differs from the country/state purchased (verified via IP2Location or MaxMind databases).</li>
                <li><strong>Premature Disconnection:</strong> A Static ISP proxy encounters permanent network failure prior to lease expiry.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Non-Eligible Replacement Scenarios</h2>
              <p>Replacements will NOT be granted in the following scenarios:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li>Target website account suspensions caused by user credentials, incorrect bot configuration, or user behavior flags.</li>
                <li>Third-party platform CAPTCHAs resulting from excessive request rates, aggressive scraping threads, or bad browser fingerprinting.</li>
                <li>Requests submitted outside the eligible warranty window (6 hours for residential proxies, 24 hours for static ISP proxies).</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Replacement Workflow</h2>
              <p>
                To replace a proxy, navigate to your <strong className="text-slate-900 dark:text-white">Customer Dashboard &gt; Active Proxies</strong>, locate the
                proxy record, and open a Support Ticket with the proxy IP/Order ID for diagnostic review and replacement.
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} BAMBI PROXY. All rights reserved.</p>
      </footer>
    </div>
  )
}
