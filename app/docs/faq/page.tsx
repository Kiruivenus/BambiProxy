import { getSession } from "@/lib/auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ExternalLink, Send, HelpCircle } from "lucide-react"
import Link from "next/link"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Frequently Asked Questions (FAQ) | Bambi Proxy",
  description:
    "Official Bambi Proxy FAQ covering SOCKS4/SOCKS5/HTTPS protocols, concurrent threads, SMTP ports, API access, SOCKS5 Login:Password authentication, proxy notes, and refund policies.",
}

const faqCategories = [
  {
    category: "Official Proxy & Technical FAQ",
    questions: [
      {
        q: "1. What types of proxy protocols does Bambi Proxy support?",
        a: "Bambi Proxy supports SOCKS4, SOCKS5, and HTTPS proxy protocols.",
      },
      {
        q: "2. How many threads can I use simultaneously?",
        a: "Customers can use an unlimited number of threads from one authorized IP address. However, connecting to the same proxy from multiple unauthorized IP addresses is prohibited. Proxies used in violation of this rule may be disabled without a refund, subject to applicable law.",
      },
      {
        q: "3. Are SMTP ports open?",
        a: "No. SMTP ports are closed on Bambi Proxy servers to prevent spam-related activities and IP blacklisting.",
      },
      {
        q: "4. Does Bambi Proxy provide an API or Telegram bot for purchasing proxies?",
        a: "API access is available. Customers interested in integration should contact Bambi Proxy support for assistance.",
      },
      {
        q: "5. Should I configure a SOCKS5 username and password?",
        a: "Yes. Configuring a unique SOCKS5 username and password in your Profile / Account Settings improves proxy security and helps prevent unauthorized access. Never use your Bambi Proxy account login password as your SOCKS5 proxy password.",
      },
      {
        q: "6. Can I add notes to purchased proxies?",
        a: "Yes. Customers can add notes immediately after purchasing a proxy or through their purchase history in the dashboard: (1) Open your purchase history / active proxies, (2) Select the desired proxy, (3) Click Add Note, and (4) Enter and save your note.",
      },
      {
        q: "7. Why does my proxy port sometimes change?",
        a: "Proxy ports may change if: (a) SOCKS5 username and password authentication has not been configured, (b) third-party software or proxy-checking websites have exposed the proxy to unauthorized users, (c) certain proxy management tools compromise proxy credentials, or (d) in rare cases, Bambi Proxy moves proxies between servers for load balancing and performance optimization. IMPORTANT: Avoid using untrusted third-party proxy-checking websites and applications.",
      },
      {
        q: "8. Does SOCKS5 support the UDP protocol?",
        a: "Yes. SOCKS5 proxies support UDP, except for MOB-type proxies.",
      },
    ],
  },
  {
    category: "Refunds, Replacements & Validity",
    questions: [
      {
        q: "What is the Facebook Marketplace 3-hour replacement policy?",
        a: "All premium residential proxies purchased specifically for Facebook Marketplace listing activities are eligible for replacement after three (3) hours from the time of purchase. Your customer dashboard automatically tracks purchase time and displays replacement eligibility.",
      },
      {
        q: "How long does an assigned proxy port remain open?",
        a: "When you purchase a daily proxy, the assigned port remains open for 24 hours (or the selected Static ISP lease duration). However, Bambi Proxy does not guarantee an uninterrupted connection throughout the entire 24-hour period.",
      },
      {
        q: "How does the 2-hour Automatic Refund Policy work?",
        a: "If a purchased proxy goes offline within two (2) hours after purchase, open your dashboard, select the affected proxy, and click the Refund button. Our system automatically verifies whether the proxy is offline and immediately credits the refund to your Bambi Proxy account balance.",
      },
      {
        q: "What if a proxy does not work and the Refund button is unavailable?",
        a: "Within five (5) hours after purchase, click Claim Bad Proxy on the proxy card (or open Support Tickets, select the affected proxy, and mark the subject as Refund). Only one refund ticket is allowed per proxy, and approved refunds are credited exclusively to your Bambi Proxy account balance.",
      },
      {
        q: "How do I avoid buying the same proxy twice?",
        a: "Keep the Exclude Used Proxies filter checked during checkout so our allocation system automatically skips any proxy IP you have previously purchased or reported.",
      },
    ],
  },
  {
    category: "Account Security & Payments",
    questions: [
      {
        q: "How is SOCKS5 Login:Password formatted?",
        a: "Authenticated proxies use the format Bambi:Bambi@12.34.56.78:12345 (Username:Password@IP:Port). You can generate or customize your SOCKS5 Login:Password in Dashboard > Settings.",
      },
      {
        q: "How is account ownership verified in case of disputes?",
        a: "If multiple individuals claim ownership of the same account, Bambi Proxy recognizes the individual who made the earliest verified transaction on that account as the rightful owner, subject to additional security verification. Transferred or resold accounts are not supported and may be suspended.",
      },
      {
        q: "Which payment methods are supported?",
        a: "Bambi Proxy supports instant Safaricom M-Pesa STK Push, Bambi Proxy Account Wallet Balance, and Litecoin (LTC) cryptocurrency deposits.",
      },
    ],
  },
]

export default async function FAQPage() {
  const session = await getSession()
  const user = session?.user
    ? { email: session.user.email, name: session.user.name, role: session.user.role }
    : null

  const mainContent = (
    <div className="space-y-6">
      {faqCategories.map((category, categoryIndex) => (
        <div key={categoryIndex} className="space-y-3">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white px-1">
            {category.category}
          </h2>
          <div className="space-y-2.5">
            {category.questions.map((item, questionIndex) => (
              <Card
                key={`${categoryIndex}-${questionIndex}`}
                className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] rounded-2xl shadow-sm"
              >
                <CardHeader className="p-4 sm:p-5 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {item.q}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 pt-0">
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">{item.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}

      {/* Still Have Questions */}
      <Card className="border-[#245BDB]/40 bg-blue-500/5 rounded-2xl shadow-sm">
        <CardHeader className="p-4 sm:p-5">
          <CardTitle className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">Didn&apos;t find your answer?</CardTitle>
          <CardDescription className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF]">
            Review our official policies or reach out to our support team 24/7 via Ticket, Telegram, or WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 pt-0 flex flex-wrap gap-2.5">
          <Button asChild className="h-8 sm:h-9 px-3.5 sm:px-4 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl cursor-pointer shadow-sm">
            <Link href="/support" className="inline-flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5" />
              Contact Support
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-8 sm:h-9 px-3.5 sm:px-4 text-xs font-semibold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white rounded-xl hover:bg-slate-50 dark:hover:bg-[#181A20] cursor-pointer">
            <Link href="/refund-policy" className="inline-flex items-center gap-1.5">
              Refund Policy
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-8 sm:h-9 px-3.5 sm:px-4 text-xs font-semibold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white rounded-xl hover:bg-slate-50 dark:hover:bg-[#181A20] cursor-pointer">
            <Link href="/docs" className="inline-flex items-center gap-1.5">
              SOCKS5 &amp; Setup Docs
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )

  if (user) {
    return (
      <DashboardLayoutClient user={user}>
        <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto">
          {/* Dashboard-Style Header Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <HelpCircle className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                    Bambi Proxy
                  </span>
                  <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                    Frequently Asked Questions
                  </h1>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                  Official technical answers, SOCKS5 setup rules, and refund guidelines for Bambi Proxy.
                </p>
              </div>
            </div>
          </div>

          {mainContent}
        </div>
      </DashboardLayoutClient>
    )
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col">
      <PublicNavBar mode="landing" />
      <main className="flex-1 container mx-auto px-4 pt-28 pb-16">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold font-sans tracking-tight text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-lg text-slate-500 dark:text-zinc-400">
            Official technical answers, SOCKS5 setup rules, and refund guidelines for Bambi Proxy
          </p>
        </div>
        <div className="max-w-4xl mx-auto">{mainContent}</div>
      </main>
    </div>
  )
}
