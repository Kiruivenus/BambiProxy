import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Terms of Service | BAMBI PROXY",
  description: "Terms and conditions governing the use of BAMBI PROXY services and website.",
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Legal Agreement</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">Terms of Service</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Last Updated: October 31, 2026</p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Agreement to Terms</h2>
              <p>
                By accessing or using BAMBI PROXY (&quot;the Service&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operated at{" "}
                <strong className="text-slate-900 dark:text-white">bambiproxy.com</strong>, you agree to be bound by these Terms of Service.
                If you disagree with any part of these terms, you may not access or use our services.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Eligibility & Account Security</h2>
              <p>
                You must be at least 18 years old or possess legal capacity in your jurisdiction to enter into this agreement.
                You are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Proxy Allocation & Usage Rights</h2>
              <p>
                BAMBI PROXY grants you a non-exclusive, non-transferable license to access network proxy endpoints
                (including Premium Residential Proxies and Static ISP Proxies) strictly in accordance with our Acceptable Use Policy.
                Proxies are allocated automatically on a daily or term-lease basis. We reserve the right to revoke or cycle any IP address that
                is flagged for abusive activity.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Payments, M-Pesa & Cryptocurrencies</h2>
              <p>
                All purchases and wallet top-ups are processed via authorized payment gateways, including Safaricom M-Pesa (via PalPluss),
                account wallet balance, and supported cryptocurrencies (Litecoin LTC). All prices are displayed in KES (Kenyan Shillings)
                with USD equivalents provided for reference. You agree that orders are considered final once automated proxy credentials have been delivered.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">5. Prohibited Activities</h2>
              <p>You agree not to use BAMBI PROXY for any of the following:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li>Distributed Denial of Service (DDoS) attacks, brute-force cracking, or port scanning.</li>
                <li>Credit card fraud, identity theft, or unauthorized payment transactions.</li>
                <li>Transmitting malicious payloads, ransomware, spyware, or botnet command-and-control operations.</li>
                <li>Spamming, harassment, or mass unsolicited messaging.</li>
                <li>Accessing or attempting to exploit unauthorized government or military infrastructure.</li>
              </ul>
              <p>
                Violation of these prohibitions will result in immediate account termination without refund and may be reported to law enforcement.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">6. Service Uptime & Warranty Disclaimer</h2>
              <p>
                While we strive for 99.9% uptime and low latency, BAMBI PROXY is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis.
                We make no warranties that third-party websites or target hosts will not block or flag IP addresses outside our control.
                Eligible defective proxies are governed strictly by our Replacement Policy.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">7. Independent Third-Party Disclaimer</h2>
              <p className="bg-white dark:bg-[#11151D] p-4 rounded-xl border border-slate-200 dark:border-[#181D29] text-xs text-slate-700 dark:text-slate-300">
                <strong>IMPORTANT NOTICE:</strong> BAMBI PROXY (bambiproxy.com) is an independent provider of proxy network infrastructure.
                BAMBI PROXY is not affiliated with, authorized, maintained, sponsored, or endorsed by Meta Platforms, Inc., Facebook, Instagram,
                WhatsApp, Google, or any of their affiliates or subsidiaries.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">8. Contact Information</h2>
              <p>
                If you have questions about these Terms of Service, contact our legal department at{" "}
                <a href="mailto:support@bambiproxy.com" className="text-[#245BDB] dark:text-blue-400 hover:underline">
                  support@bambiproxy.com
                </a>{" "}
                or through our official Telegram support channel.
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
