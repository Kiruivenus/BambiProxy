import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Acceptable Use Policy | BAMBI PROXY",
  description: "Rules, permitted use cases, and prohibited activities for the BAMBI PROXY network.",
}

export default function AcceptableUsePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Network Standards</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">Acceptable Use Policy (AUP)</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Last Updated: October 31, 2026</p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Purpose & Scope</h2>
              <p>
                This Acceptable Use Policy defines the acceptable and strictly forbidden uses of BAMBI PROXY services.
                Our goal is to protect the integrity, reputation, and uptime of our residential and ISP IP network for all legitimate clients.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Permitted & Legitimate Use Cases</h2>
              <p>BAMBI PROXY welcomes clients utilizing proxies for lawful business and engineering workflows, including:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li>Search engine rank tracking (SERP monitoring) and SEO analytics.</li>
                <li>E-commerce market research, catalog price comparison, and inventory verification.</li>
                <li>Digital advertising fraud detection and brand protection auditing.</li>
                <li>Authorized multi-account social media management using anti-detect browser platforms.</li>
                <li>Website localization testing and international content QA.</li>
                <li>Lawful public web data gathering adhering to target robots.txt guidelines.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Zero-Tolerance Prohibited Activities</h2>
              <p>The following activities are strictly prohibited across our entire network infrastructure:</p>
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-200 text-xs space-y-2">
                <p><strong>Immediate Account Termination & Blacklist:</strong></p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Initiating or participating in Denial of Service (DDoS) or SYN flood attacks.</li>
                  <li>Spamming, SMTP bulk unauthenticated mailing, or phishing email campaigns.</li>
                  <li>Credential stuffing, brute-force dictionary attacks, or password spraying.</li>
                  <li>Credit card fraud, card testing, banking scams, or wire fraud.</li>
                  <li>Hosting or distributing malware, trojans, ransomware, or keyloggers.</li>
                  <li>Accessing unauthorized government, critical infrastructure, or healthcare portals.</li>
                  <li>Any transmission of child sexual abuse material (CSAM) or terror-related content.</li>
                </ul>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Enforcement & Reporting</h2>
              <p>
                We employ automated traffic anomaly detectors to intercept abusive patterns in real time. If a violation is detected,
                access to affected IPs will be terminated instantly without warning or refund.
              </p>
              <p>
                To report network abuse originating from our subnets, email our abuse response team at{" "}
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
