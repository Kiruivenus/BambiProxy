import { getSession } from "@/lib/auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Shield, Zap, ExternalLink, Server, Terminal, Lock, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Documentation & SOCKS5 Authentication Guide | BAMBI PROXY",
  description:
    "Complete documentation, SOCKS5 Login:Password authentication setup, protocol support (SOCKS4, SOCKS5, HTTPS), and integration guides for BAMBI PROXY.",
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
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-3">
        {guides.map((guide) => {
          const Icon = guide.icon
          return (
            <Link key={guide.title} href={guide.href}>
              <Card className="h-full bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white hover:border-[#245BDB]/60 transition-all">
                <CardHeader>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${guide.bg}`}>
                    <Icon className={`h-6 w-6 ${guide.color}`} />
                  </div>
                  <CardTitle className="mt-4 text-base font-bold">{guide.title}</CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
                    {guide.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#181D29]"
                  >
                    View Policy &amp; Guide
                    <ExternalLink className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Section 16 & 17: SOCKS5 Login and Password Authentication */}
      <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Lock className="h-5 w-5 text-[#245BDB] dark:text-blue-400" />
            SOCKS5 Login and Password Authentication
          </CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            BAMBI PROXY supports SOCKS4, SOCKS5 (with UDP support except MOB-type proxies), and HTTPS protocols.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            BAMBI PROXY allows customers to purchase and use proxies secured with SOCKS5 username and password
            authentication. Authenticated proxies use the following format:
          </p>

          <pre className="p-3.5 rounded-xl bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#181D29] text-xs font-mono text-emerald-400 overflow-x-auto">
            Bambi:Bambi@12.34.56.78:12345
          </pre>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Username</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">Bambi</span>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Password</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">Bambi</span>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Proxy IP Address</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">12.34.56.78</span>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Proxy Port</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">12345</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="font-bold text-slate-900 dark:text-white">How to Configure SOCKS5 Authentication:</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Log in to your BAMBI PROXY customer dashboard.</li>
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
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 space-y-2 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Important Security Notice</span>
            </div>
            <p>
              Do <strong>not</strong> use your BAMBI PROXY account login credentials as your SOCKS5 proxy authentication
              credentials.
            </p>
            <p>
              Once SOCKS5 authentication is activated, all applicable purchased proxies will require the configured
              username and password. Without valid authentication credentials, connections will be rejected. If
              authentication is not configured, supported proxies may continue operating without username and password
              authorization.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="h-5 w-5 text-[#245BDB] dark:text-blue-400" />
            Getting Started with BAMBI PROXY
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {[
              {
                title: "1. Create Your Account & Accept Service Policies",
                description:
                  "Register your own independent BAMBI PROXY account and configure your custom SOCKS5 Login:Password in Settings.",
              },
              {
                title: "2. Choose Category & Enable Exclude Used Proxies",
                description:
                  "Select Premium Residential Proxies or Static ISP Proxies and keep Exclude Used Proxies enabled to avoid repurchasing prior IPs.",
              },
              {
                title: "3. Complete Checkout via M-Pesa, Wallet, or Litecoin",
                description:
                  "Pay via Safaricom M-Pesa STK push, BAMBI PROXY Wallet balance, or Litecoin (LTC) with automated allocation.",
              },
              {
                title: "4. Manage Proxies, Notes & Replacement Timers",
                description:
                  "Add custom notes to purchased proxies, monitor the 3-hour Facebook Marketplace replacement timer, or use the 2-hour offline Refund check.",
              },
            ].map((item, index) => (
              <div
                key={index}
                className="flex gap-4 p-3 rounded-lg bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]"
              >
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#245BDB] text-white text-xs font-bold">
                  {index + 1}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Terminal className="h-5 w-5 text-[#245BDB] dark:text-blue-400" />
            Integration Code Snippets
          </CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            Connect from one authorized IP address using SOCKS5, SOCKS4, or HTTPS.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">SOCKS5 cURL Example:</p>
            <pre className="p-3 rounded-lg bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#181D29] text-[11px] font-mono text-emerald-400 overflow-x-auto">
              curl --socks5 Bambi:Bambi@12.34.56.78:12345 https://ipinfo.io/json
            </pre>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Python Requests Example:</p>
            <pre className="p-3 rounded-lg bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#181D29] text-[11px] font-mono text-emerald-400 overflow-x-auto">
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

      <Card className="border-[#245BDB]/40 bg-blue-500/5 text-slate-900 dark:text-white">
        <CardHeader>
          <CardTitle className="text-base font-bold">Need API Access or Technical Support?</CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            API access is available — contact our official BAMBI PROXY support team on Telegram, WhatsApp, or via
            Dashboard Tickets.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href="/support">
              <Button className="h-9 px-4 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg">
                Customer Support Hub
              </Button>
            </Link>
            <a href="https://t.me/bambiproxy" target="_blank" rel="noopener noreferrer">
              <Button
                variant="outline"
                className="h-9 px-4 text-xs font-semibold rounded-lg border-slate-200 dark:border-[#181D29] bg-white dark:bg-[#11151D] text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-[#181D29]"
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
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-extrabold font-sans tracking-tight text-slate-900 dark:text-white">
              BAMBI PROXY Documentation
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              SOCKS5 authentication, protocol specifications, refund rules, and integration guides
            </p>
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
            BAMBI PROXY Documentation
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Everything you need to know about SOCKS5 authentication, protocols, policies, and deploying your proxies
          </p>
        </div>
        {mainContent}
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} BAMBI PROXY. All rights reserved.</p>
      </footer>
    </div>
  )
}
