import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Refund & Cancellation Policy | BAMBI PROXY",
  description: "Official refund and cancellation guidelines for BAMBI PROXY services and wallet balances.",
}

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-slate-200 dark:border-[#181D29] pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Billing & Guarantees</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-sans mt-2 text-slate-900 dark:text-white">Refund & Cancellation Policy</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Last Updated: October 31, 2026</p>
          </div>

          <div className="max-w-none text-slate-600 dark:text-slate-300 text-sm space-y-6 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Nature of Digital Proxy Products</h2>
              <p>
                Due to the immediate digital delivery of network proxy credentials (IP, Port, Username, and Password) upon successful payment,
                orders are generally non-refundable once allocated, except as explicitly detailed in this policy and our Replacement Policy.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Automatic Stock Depletion Refunds</h2>
              <p>
                If an M-Pesa or cryptocurrency payment completes successfully but the system is unable to fulfill your order due to an unexpected
                inventory stockout, the system automatically credits 100% of the purchase amount directly to your BAMBI PROXY account wallet balance.
                You may use this balance immediately to select an alternate region or request a manual reversal to your original payment method.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Defective or Offline Proxies</h2>
              <p>
                If a proxy assigned to you fails connectivity tests or is determined to be offline upon initial delivery, you are entitled to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                <li>An immediate automated replacement IP through your customer dashboard.</li>
                <li>Or, if no alternate stock is available, a full wallet credit for the affected IP.</li>
              </ul>
              <p>
                Defective proxy claims must be reported within 6 hours of initial purchase for Residential Proxies and within 24 hours for Static ISP Proxies.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Wallet Balance Reversals</h2>
              <p>
                Unused account funds deposited into your BAMBI PROXY wallet may be refunded to your original M-Pesa account upon written request
                to <a href="mailto:support@bambiproxy.com" className="text-[#245BDB] dark:text-blue-400 hover:underline">support@bambiproxy.com</a>, subject to standard
                payment gateway processing fees (typically 1.5% to 3%). Funds already expended on active proxy leases are not eligible for wallet reversal.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">5. How to Request Assistance</h2>
              <p>
                To request a refund or dispute a transaction, please open a support ticket in your dashboard or message our official Telegram support
                with your Order ID, registered account email, and M-Pesa confirmation code.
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
