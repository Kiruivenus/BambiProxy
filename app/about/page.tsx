import { PublicNavBar } from "@/components/public-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Globe, Shield, Zap } from "lucide-react"
import Link from "next/link"

export const metadata = {
  title: "About Bambi Proxy | Enterprise Proxy Network & Global Infrastructure",
  description: "Learn more about Bambi Proxy, our mission, high-speed global proxy network infrastructure, and automated M-Pesa provisioning standards.",
  alternates: { canonical: "https://bambiproxy.com/about" },
  openGraph: {
    title: "About Bambi Proxy | Global Proxy Network",
    description: "Learn more about Bambi Proxy, our global network, and engineering standards.",
    url: "https://bambiproxy.com/about",
    type: "website",
  },
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-5xl mx-auto space-y-16">
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF] px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
              Company & Network
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-sans text-slate-900 dark:text-white">
              About{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#3B82F6]">
                Bambi Proxy
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              We engineer enterprise-grade residential and dedicated ISP proxy networks designed for high-concurrency
              automation, competitive data aggregation, and resilient account management.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 dark:bg-black border border-blue-500/20 dark:border-[#181D29] flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] mb-3">
                  <Globe className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Authentic Residential Pools</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Real residential IP subnets assigned by Tier-1 consumer ISPs worldwide ensure minimum fraud scores and maximum bypass rates.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 dark:bg-black border border-blue-500/20 dark:border-[#181D29] flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] mb-3">
                  <Zap className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Instant Delivery Engine</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Fully automated provisioning assigns live, pre-tested proxy credentials within seconds of completing M-Pesa or cryptocurrency checkout.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 dark:bg-black border border-blue-500/20 dark:border-[#181D29] flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] mb-3">
                  <Shield className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Uncompromising Security</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Encrypted authentication tokens, isolated proxy credentials, and strict adherence to zero traffic inspection principles.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="p-8 sm:p-12 rounded-2xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] space-y-6">
            <h2 className="text-2xl font-bold font-sans text-slate-900 dark:text-white">Our Architecture & Standards</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                Founded to bridge the gap between expensive enterprise proxy vendors and unreliable public scrapers,
                Bambi Proxy delivers robust network infrastructure with flexible, honest daily pricing and localized payment integrations
                such as Safaricom M-Pesa alongside global cryptocurrencies.
              </p>
              <p>
                Our core routing infrastructure is distributed across low-latency edge points in the United States, Europe, and Asia,
                maintaining active health monitoring to cycle out degraded nodes before clients ever experience packet drops.
              </p>
            </div>
            <div className="pt-4 flex flex-wrap gap-4">
              <Link href="/buy">
                <Button className="h-11 px-6 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl">
                  Get Started Today
                </Button>
              </Link>
              <Link href="/contact">
                <Button
                  variant="outline"
                  className="h-11 px-6 text-xs font-semibold rounded-xl border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-900"
                >
                  Talk to Support
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
