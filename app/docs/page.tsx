import { getSession } from "@/lib/auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Shield, Zap, ExternalLink, Server, Terminal } from "lucide-react"
import Link from "next/link"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { PublicNavBar } from "@/components/public-navbar"

export const metadata = {
  title: "Documentation & Guides | BAMBI PROXY",
  description: "Complete documentation and integration guides for BAMBI PROXY residential and static ISP proxies.",
}

export default async function DocsPage() {
  const session = await getSession()
  const user = session?.user ? { email: session.user.email, name: session.user.name, role: session.user.role } : null

  const guides = [
    {
      icon: Zap,
      title: "Quickstart Integration",
      description: "Learn how to authenticate, retrieve, and use your proxy credentials in minutes.",
      href: "/guides/getting-started",
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      icon: Shield,
      title: "Anti-Detect Browsers",
      description: "Step-by-step setup for AdsPower, Dolphin{anty}, Multilogin, and GoLogin.",
      href: "/docs/faq",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      icon: Server,
      title: "Static ISP Setup",
      description: "Best practices for managing dedicated static IPs and preventing leaks.",
      href: "/static-isp-proxies",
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
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">{guide.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#181D29]"
                  >
                    Read Guide
                    <ExternalLink className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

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
                title: "1. Create Your Account",
                description: "Sign up for a free BAMBI PROXY customer account with your email and secure password.",
              },
              {
                title: "2. Choose Your Proxy Category",
                description: "Select Premium Residential Proxies for rotating tasks or Static ISP Proxies for dedicated long-term sessions.",
              },
              {
                title: "3. Complete Checkout via M-Pesa or Crypto",
                description: "Pay conveniently via Safaricom M-Pesa STK push, Wallet balance, or Litecoin (LTC) with automated confirmation.",
              },
              {
                title: "4. Receive Instant Credentials",
                description: "Your proxies are allocated in seconds. Access IP, Port, Username, and Password in your dashboard or download as TXT/CSV.",
              },
              {
                title: "5. Configure Your Application or Browser",
                description: "Plug the credentials directly into your anti-detect browser, curl commands, Python scraper, or bot software.",
              },
            ].map((item, index) => (
              <div key={index} className="flex gap-4 p-3 rounded-lg bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#245BDB] text-white text-xs font-bold">
                  {index + 1}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">{item.description}</p>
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
            Use standard HTTP or SOCKS5 proxy strings with your favorite tools.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">cURL Example:</p>
            <pre className="p-3 rounded-lg bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#181D29] text-[11px] font-mono text-emerald-400 overflow-x-auto">
              curl -x http://username:password@ip:port https://ipinfo.io/json
            </pre>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Python Requests Example:</p>
            <pre className="p-3 rounded-lg bg-slate-950 dark:bg-black border border-slate-200 dark:border-[#181D29] text-[11px] font-mono text-emerald-400 overflow-x-auto">
{`import requests

proxies = {
    "http": "http://username:password@ip:port",
    "https": "http://username:password@ip:port",
}

response = requests.get("https://ipinfo.io/json", proxies=proxies)
print(response.json())`}
            </pre>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[#245BDB]/40 bg-blue-500/5 text-slate-900 dark:text-white">
        <CardHeader>
          <CardTitle className="text-base font-bold">Need Technical Assistance?</CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            Our network engineers are on standby 24/7 on Telegram and WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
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
                Telegram Channel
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
              Technical specifications, setup guides, and proxy integration resources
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
            Developer & User Docs
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-sans tracking-tight text-slate-900 dark:text-white">
            BAMBI PROXY Documentation
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Everything you need to know about purchasing, configuring, and deploying your proxies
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
