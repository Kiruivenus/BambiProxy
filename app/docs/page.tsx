import { getSession } from "@/lib/auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Shield, Zap, ExternalLink, Server, Terminal, Lock, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Documentation & SOCKS5 Authentication Guide | Bambi Proxy",
  description:
    "Complete documentation, SOCKS5 Login:Password authentication setup, protocol support (SOCKS4, SOCKS5, HTTPS), and integration guides for Bambi Proxy.",
}

export default async function DocsPage() {
  const session = await getSession()
  const user = session?.user ? { email: session.user.email, name: session.user.name, role: session.user.role } : null

  const guides = [
    {
      icon: Zap,
      title: "Official FAQ & Rules",
      description: "Protocols (SOCKS4/SOCKS5/HTTPS), threads, UDP support, proxy notes, and closed SMTP rules.",
      href: "/docs/faq",
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      icon: Shield,
      title: "Refund & 3h FB Policy",
      description: "3-hour Facebook Marketplace replacement, 2-hour offline auto-refund, and 5-hour bad proxy claims.",
      href: "/refund-policy",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      icon: Server,
      title: "Terms & Account Policy",
      description: "Prohibited activities, single-IP thread rules, account ownership, and service policies.",
      href: "/terms",
      color: "text-purple-500",
      bg: "bg-purple-500/10",
    },
  ]

  const mainContent = (
    <div className="space-y-6">
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        {guides.map((guide) => {
          const Icon = guide.icon
          return (
            <Link key={guide.title} href={guide.href}>
              <Card className="h-full bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white hover:border-[#245BDB]/60 hover:bg-slate-50/50 dark:hover:bg-[#181A20] transition-all rounded-2xl shadow-sm">
                <CardHeader className="p-4 sm:p-5">
                  <div className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl ${guide.bg}`}>
                    <Icon className={`h-5 w-5 ${guide.color}`} />
                  </div>
                  <CardTitle className="mt-3 text-xs sm:text-sm font-bold">{guide.title}</CardTitle>
                  <CardDescription className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF]">
                    {guide.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#181A20] h-8 sm:h-9 rounded-xl cursor-pointer"
                  >
                    View Policy &amp; Guide
                    <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Section 16 & 17: SOCKS5 Login and Password Authentication */}
      <Card className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-2xl shadow-sm">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#22252C]">
          <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-tight">
            <Lock className="h-4 w-4 text-[#245BDB] dark:text-blue-400" />
            SOCKS5 Login and Password Authentication
          </CardTitle>
          <CardDescription className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF]">
            Bambi Proxy supports SOCKS4, SOCKS5 (with UDP support except MOB-type proxies), and HTTPS protocols.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4 text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
          <p>
            Bambi Proxy allows customers to purchase and use proxies secured with SOCKS5 username and password
            authentication. Authenticated proxies use the following format:
          </p>

          <pre className="p-3 rounded-xl bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#22252C] text-xs font-mono text-emerald-400 overflow-x-auto">
            Bambi:Bambi@12.34.56.78:12345
          </pre>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-[#8E95A2] block">Username</span>
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">Bambi</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-[#8E95A2] block">Password</span>
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">Bambi</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-[#8E95A2] block">Proxy IP Address</span>
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">12.34.56.78</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-[#8E95A2] block">Proxy Port</span>
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">12345</span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="font-bold text-slate-900 dark:text-white">How to Configure SOCKS5 Authentication:</p>
            <ol className="list-decimal pl-5 space-y-1 text-[11px] sm:text-xs">
              <li>Log in to your Bambi Proxy customer dashboard.</li>
              <li>
                Navigate to{" "}
                <Link
                  href="/dashboard/settings"
                  className="text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline"
                >
                  Profile / Account Settings
                </Link>
                .
              </li>
              <li>
                Select <strong>Change SOCKS5 Login:Password</strong>.
              </li>
              <li>Generate a random username and password or create your own credentials.</li>
              <li>Save the authentication settings.</li>
            </ol>
          </div>

          {/* Section 17: Important Security Notice */}
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 space-y-1.5 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Important Security Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Do <strong>not</strong> use your Bambi Proxy account login credentials as your SOCKS5 proxy authentication
              credentials.
            </p>
            <p className="text-[11px] leading-relaxed">
              Once SOCKS5 authentication is activated, all applicable purchased proxies will require the configured
              username and password. Without valid authentication credentials, connections will be rejected.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-2xl shadow-sm">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#22252C]">
          <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-tight">
            <BookOpen className="h-4 w-4 text-[#245BDB] dark:text-blue-400" />
            Getting Started with Bambi Proxy
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="space-y-2.5">
            {[
              {
                title: "1. Create Your Account & Accept Service Policies",
                description:
                  "Register your own independent Bambi Proxy account and configure your custom SOCKS5 Login:Password in Settings.",
              },
              {
                title: "2. Choose Category & Enable Exclude Used Proxies",
                description:
                  "Select Premium Residential Proxies or Static ISP Proxies and keep Exclude Used Proxies enabled to avoid repurchasing prior IPs.",
              },
              {
                title: "3. Complete Checkout via M-Pesa, Wallet, or Litecoin",
                description:
                  "Pay via Safaricom M-Pesa STK push, Bambi Proxy Wallet balance, or Litecoin (LTC) with automated allocation.",
              },
              {
                title: "4. Manage Proxies, Notes & Replacement Timers",
                description:
                  "Add custom notes to purchased proxies, monitor the 3-hour Facebook Marketplace replacement timer, or use the 2-hour offline Refund check.",
              },
            ].map((item, index) => (
              <div
                key={index}
                className="flex gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]"
              >
                <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#245BDB] text-white text-[11px] font-bold">
                  {index + 1}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-2xl shadow-sm">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#22252C]">
          <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-tight">
            <Terminal className="h-4 w-4 text-[#245BDB] dark:text-blue-400" />
            Integration Code Snippets
          </CardTitle>
          <CardDescription className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF]">
            Connect from one authorized IP address using SOCKS5, SOCKS4, or HTTPS.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">SOCKS5 cURL Example:</p>
            <pre className="p-3 rounded-xl bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#22252C] text-[11px] font-mono text-emerald-400 overflow-x-auto">
              curl --socks5 Bambi:Bambi@12.34.56.78:12345 https://ipinfo.io/json
            </pre>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Python Requests Example:</p>
            <pre className="p-3 rounded-xl bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#22252C] text-[11px] font-mono text-emerald-400 overflow-x-auto">
              {`import requests

proxies = {
    "http": "socks5://Bambi:Bambi@12.34.56.78:12345",
    "https": "socks5://Bambi:Bambi@12.34.56.78:12345",
}

response = requests.get("https://ipinfo.io/json", proxies=proxies)
print(response.json())`}
            </pre>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#245BDB]/40 bg-blue-500/5 text-slate-900 dark:text-white rounded-2xl">
        <CardHeader className="p-4 sm:p-5">
          <CardTitle className="text-xs sm:text-sm font-bold uppercase tracking-tight">Need API Access or Technical Support?</CardTitle>
          <CardDescription className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF]">
            API access is available — contact our official Bambi Proxy support team on Telegram, WhatsApp, or via
            Dashboard Tickets.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 pt-0">
          <div className="flex flex-wrap gap-2.5">
            <Link href="/support">
              <Button className="h-8 sm:h-9 px-3.5 sm:px-4 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl cursor-pointer shadow-sm">
                Customer Support Hub
              </Button>
            </Link>
            <a href="https://t.me/bambiproxy" target="_blank" rel="noopener noreferrer">
              <Button
                variant="outline"
                className="h-8 sm:h-9 px-3.5 sm:px-4 text-xs font-semibold rounded-xl border-slate-200 dark:border-[#262934] bg-white dark:bg-[#111318] text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-[#181A20] cursor-pointer"
              >
                Telegram Support
              </Button>
            </a>
          </div>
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
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                    Bambi Proxy
                  </span>
                  <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                    Documentation & Integration Hub
                  </h1>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                  SOCKS5 authentication setup, protocol specifications (SOCKS4/SOCKS5/HTTPS), and quick integration snippets.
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
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col">
      <PublicNavBar mode="landing" />
      <main className="flex-1 max-w-5xl mx-auto px-4 pt-28 pb-16 w-full">
        <div className="mb-10 text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">
            Developer &amp; User Docs
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-sans tracking-tight text-slate-900 dark:text-white">
            Bambi Proxy Documentation
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Everything you need to know about SOCKS5 authentication, protocols, policies, and deploying your proxies
          </p>
        </div>
        {mainContent}
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
