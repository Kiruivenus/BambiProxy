import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Privacy Policy | BAMBI PROXY",
  description: "Privacy policy detailing data collection, processing, and protection practices at BAMBI PROXY.",
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">User Privacy</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">Privacy Policy</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Last Updated: October 31, 2026</p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Information We Collect</h2>
              <p>
                At BAMBI PROXY, we practice minimal data retention to safeguard client privacy. We collect only the data necessary to provide and service your proxy access:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li><strong>Account Data:</strong> Email address, encrypted password hash (bcrypt), and account creation timestamp.</li>
                <li><strong>Transaction Records:</strong> Payment gateway transaction IDs (e.g. M-Pesa receipt codes, PalPluss references, LTC transaction hashes), amounts, and timestamps for accounting verification.</li>
                <li><strong>Technical Logs:</strong> IP address used during dashboard authentication and session security tokens.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Proxy Traffic & No-Log Policy</h2>
              <p>
                We do NOT inspect, record, or retain logs of the websites, URLs, content, or DNS requests transmitted through our proxy network.
                Our routing nodes operate as transparent proxies designed to forward encrypted client traffic without storage.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. How We Protect Your Data</h2>
              <p>
                All account data is stored in encrypted databases protected behind firewall rules and strict access controls.
                Sensitive credentials such as proxy passwords and API keys are cryptographically isolated.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Third-Party Service Providers</h2>
              <p>
                We collaborate with authorized third-party providers solely for payment processing:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li><strong>PalPluss & Safaricom:</strong> For processing M-Pesa mobile money transactions securely via automated STK push.</li>
                <li><strong>Litecoin Blockchain Network:</strong> For cryptographic validation of decentralized cryptocurrency payments.</li>
              </ul>
              <p>
                We never sell, rent, or trade your personal information with marketing companies or advertisers.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">5. Cookies & Session Storage</h2>
              <p>
                We use secure, HTTP-only session cookies strictly required for user authentication, maintaining your active login state,
                and remembering your theme preferences. We do not use third-party tracking or advertising cookies.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">6. Your Rights</h2>
              <p>
                You have the right to request a copy of your account data or request complete account deletion at any time by contacting{" "}
                <a href="mailto:support@bambiproxy.com" className="text-[#245BDB] dark:text-blue-400 hover:underline">
                  support@bambiproxy.com
                </a>.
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
