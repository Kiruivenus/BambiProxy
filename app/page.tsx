import { getSession } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { redirect } from "next/navigation"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { ReviewsMarqueeSection } from "@/components/reviews-marquee"
import { PartnersMarquee } from "@/components/partners-marquee"
import { Button } from "@/components/ui/button"
import {
  Globe,
  Shield,
  Zap,
  CreditCard,
  Server,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Send,
  HelpCircle,
  ChevronRight,
  Smartphone,
} from "lucide-react"
import Link from "next/link"
import type { Pricing } from "@/lib/types"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const session = await getSession()

  if (session?.user) {
    redirect("/dashboard")
  }

  let stats = {
    locationsCount: 0,
    inventoryCount: 0,
    successfulOrders: 0,
    customersCount: 0,
  }

  let pricingPackages: Pricing[] = []

  try {
    const db = await getDb()
    const now = new Date()

    const [locations, inventory, orders, customers, pricingList] = await Promise.all([
      db.collection<Pricing>("pricing").distinct("country", { isEnabled: true }),
      db.collection("proxies").countDocuments({ isActive: true, status: "available", expiresAt: { $gt: now } }),
      db.collection("orders").countDocuments({ status: "paid" }),
      db.collection("users").countDocuments({ role: "user" }),
      db.collection<Pricing>("pricing").find({ isEnabled: true }).limit(6).toArray(),
    ])

    stats = {
      locationsCount: locations.length,
      inventoryCount: inventory,
      successfulOrders: orders,
      customersCount: customers,
    }
    pricingPackages = pricingList
  } catch (err) {
    console.error("Failed to load homepage DB metrics:", err)
  }

  const faqs = [
    {
      q: "What is Bambi Proxy and how does it work?",
      a: "Bambi Proxy is the #1 proxy provider in Kenya and worldwide offering premium Residential, dedicated Static ISP, and specialized Facebook Marketplace proxies. We provide automated instant provisioning with M-Pesa STK push, cryptocurrency, and wallet checkout.",
    },
    {
      q: "How do I buy proxies using M-Pesa?",
      a: "Select your desired proxy category (Facebook Marketplace, Residential, or Static ISP) and duration (Daily, Weekly, or Monthly), choose M-Pesa STK push, enter your phone number, and confirm the prompt on your phone. Your proxy credentials (IP, Port, Username, Password) appear in your live dashboard immediately.",
    },
    {
      q: "What makes Facebook Marketplace Proxies different?",
      a: "Our Facebook Marketplace proxies use clean, ethically sourced residential ASN pools with zero fraud scores and high trust ratings. They mimic genuine local residential internet connections, preventing Facebook account restrictions, security checkpoints, and listing shadowbans.",
    },
    {
      q: "Are Bambi Proxy residential proxies private or shared?",
      a: "All Static ISP and Premium Residential proxies are 100% private and dedicated to a single user. Once purchased, they are instantly removed from available stock and never resold. Facebook Marketplace proxies operate in dedicated, high-speed shared pools with strict maximum concurrent usage rules set by the network.",
    },
    {
      q: "What types of proxy protocols does Bambi Proxy support?",
      a: "Bambi Proxy supports both HTTP, HTTPS, and SOCKS5 dual-stack proxy protocols. All endpoints are fully compatible with anti-detect browsers (AdsPower, Dolphin{anty}, GoLogin), bot runners, scrapers, and automation scripts.",
    },
    {
      q: "What are your replacement and refund policies?",
      a: "Facebook Marketplace residential proxies become eligible for replacement 3 hours after purchase. Offline proxies qualify for automatic wallet refund verification within 2 hours of purchase, or manual Claim Bad Proxy support tickets within 5 hours.",
    },
  ]

  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white selection:bg-[#245BDB]/40 selection:text-white font-sans antialiased">
      <PublicNavBar mode="landing" />

      <main className="overflow-hidden">
        {/* HERO SECTION */}
        <section className="relative pt-32 pb-20 md:pt-44 md:pb-32 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#245BDB]/10 dark:from-[#245BDB]/15 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 mx-auto px-4 sm:px-6 md:px-10 lg:px-12 w-full max-w-7xl xl:max-w-[1536px] text-center">
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] mb-5 text-slate-900 dark:text-white uppercase">
              Premium Residential Proxies <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#3B82F6]">
                For Online Business.
              </span>
            </h1>

            <p className="mx-auto max-w-3xl text-xs sm:text-sm md:text-base lg:text-lg text-slate-600 dark:text-slate-400 mb-8 leading-relaxed font-normal">
              Reliable residential and static ISP proxy solutions with flexible geographic coverage, secure purchasing, and instant automated delivery.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md mx-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto h-12 px-7 text-xs font-bold uppercase tracking-wider bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.02]"
                asChild
              >
                <Link href="/buy">
                  Buy Proxies
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-12 px-7 text-xs font-bold uppercase tracking-wider border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-white rounded-lg transition-all"
                asChild
              >
                <Link href="#products">Explore Our Services</Link>
              </Button>
            </div>

            <div className="mt-12 sm:mt-16 pt-6 sm:pt-8 w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl mx-auto rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black p-4 sm:p-6 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-[#181D29] text-xs text-slate-500 dark:text-slate-400 font-mono">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-slate-700 dark:text-slate-300 font-semibold">bambi-network-mesh-v2.pool</span>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">99.9% Uptime SLA</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-left">
                <div className="p-3.5 sm:p-4 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Protocols</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">HTTP / SOCKS5</div>
                </div>
                <div className="p-3.5 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">IP Rotation</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">Sticky & Dynamic</div>
                </div>
                <div className="p-3.5 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Targeting</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">Country / State / City</div>
                </div>
                <div className="p-3.5 rounded-lg bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Fulfillment</div>
                  <div className="text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400 mt-1">Instant Automated</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRUST INDICATORS */}
        <section className="py-12 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center">
              <div className="p-4">
                <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {stats.locationsCount > 0 ? `${stats.locationsCount}+` : "Global"}
                </div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                  Available Locations
                </div>
              </div>
              <div className="p-4">
                <div className="text-2xl sm:text-4xl font-extrabold text-[#245BDB] dark:text-[#3B82F6] tracking-tight">
                  {stats.inventoryCount > 0 ? `${stats.inventoryCount}+` : "Available"}
                </div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                  Available Proxy Stock
                </div>
              </div>
              <div className="p-4">
                <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {stats.successfulOrders > 0 ? `${stats.successfulOrders}+` : "Verified"}
                </div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                  Successful Orders
                </div>
              </div>
              <div className="p-4">
                <div className="text-2xl sm:text-4xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {stats.customersCount > 0 ? `${stats.customersCount}+` : "Active"}
                </div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                  Registered Customers
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRUSTED PARTNERS RIGHT-TO-LEFT MARQUEE */}
        <PartnersMarquee />

        {/* PRODUCT CATEGORIES */}
        <section id="products" className="py-20 md:py-28 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Three Purpose-Built Proxy Solutions
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                Separate inventory pools, strict duration isolation, and automated provisioning for Facebook Marketplace, residential, and static ISP workloads.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              {/* Solution 1: Facebook Marketplace Proxies */}
              <div className="rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black p-6 sm:p-7 flex flex-col justify-between hover:border-[#245BDB]/50 transition-all duration-300">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-xl bg-[#245BDB]/10 dark:bg-[#245BDB]/15 border border-[#245BDB]/25 flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6]">
                      <Smartphone className="h-6 w-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-blue-500/10 dark:bg-black border border-blue-500/25 dark:border-[#181D29] text-[#245BDB] dark:text-[#3B82F6]">
                      Most Popular
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    Facebook Marketplace Proxies
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                    Clean, high-reputation residential endpoints tailored specifically for Facebook Marketplace storefronts to eliminate checkpoints and listing shadowbans.
                  </p>

                  <ul className="space-y-2.5 mb-8 text-xs text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                      <span>Dedicated clean residential ASN pools</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                      <span>Zero fraud score / anti-ban protection</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                      <span>24 Hours, 7 Days, and 30 Days access packages</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                      <span>Strict plan duration pool isolation</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                      <span>Automated M-Pesa & crypto instant activation</span>
                    </li>
                  </ul>
                </div>

                <Button
                  className="w-full h-11 text-xs font-bold uppercase tracking-wider bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg transition-all"
                  asChild
                >
                  <Link href="/buy?category=fb_marketplace">
                    Order FB Marketplace
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>

              {/* Solution 2: Premium Residential Proxies */}
              <div className="rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black p-6 sm:p-7 flex flex-col justify-between hover:border-emerald-500/50 transition-all duration-300">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <Globe className="h-6 w-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 dark:bg-black border border-emerald-500/25 dark:border-[#181D29] text-emerald-600 dark:text-emerald-400">
                      100% Dedicated
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    Premium Residential Proxies
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                    Strictly individual residential IPs sold to 1 user only with immediate stock isolation, country targeting, and HTTP/SOCKS5 support.
                  </p>

                  <ul className="space-y-2.5 mb-8 text-xs text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>100% Private (Dedicated to 1 user only)</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>Multiple countries: USA, UK, Canada, Kenya & more</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>HTTP and SOCKS5 dual protocol compatibility</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>Live stock availability check prior to order</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>Instant credentials delivery to dashboard</span>
                    </li>
                  </ul>
                </div>

                <Button
                  variant="outline"
                  className="w-full h-11 text-xs font-bold uppercase tracking-wider border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-white rounded-lg transition-all"
                  asChild
                >
                  <Link href="/buy?category=residential">
                    Explore Residential
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>

              {/* Solution 3: Static Residential / ISP Proxies */}
              <div className="rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black p-6 sm:p-7 flex flex-col justify-between hover:border-amber-500/50 transition-all duration-300">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-500">
                      <Server className="h-6 w-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 dark:bg-black border border-amber-500/25 dark:border-[#181D29] text-amber-500">
                      Static ISP
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    Static Residential / ISP Proxies
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                    Dedicated ISP proxies designed for workloads requiring fixed IP consistency, zero connection drops, and long-term stable operations.
                  </p>

                  <ul className="space-y-2.5 mb-8 text-xs text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>Fixed, static IP allocation per customer</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>Consistent connectivity without mid-session drops</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>State and city targeting options</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>30-Day and 180-Day (6 Months) access tiers</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>Dedicated high-speed gigabit uplink</span>
                    </li>
                  </ul>
                </div>

                <Button
                  variant="outline"
                  className="w-full h-11 text-xs font-bold uppercase tracking-wider border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-white rounded-lg transition-all"
                  asChild
                >
                  <Link href="/buy?category=static_isp">
                    Explore Static ISP
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* WHY CHOOSE Bambi Proxy */}
        <section className="py-20 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Engineered for Enterprise Stability
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                Why developers, data teams, and automation engineers trust the Bambi Proxy infrastructure.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {[
                {
                  icon: Smartphone,
                  title: "Automated M-Pesa STK Push",
                  desc: "No credit card barriers. Initiate payments directly from your phone in Kenya and receive automatic fulfillment within seconds.",
                },
                {
                  icon: Zap,
                  title: "Instant Automated Delivery",
                  desc: "Zero manual waiting. Once your payment clears via webhook, our allocation engine provisions credentials immediately into your vault.",
                },
                {
                  icon: Shield,
                  title: "Double-Allocation Prevention",
                  desc: "Atomic database counters and unique 4-digit verification tracking ensure you never receive saturated or duplicate proxies.",
                },
                {
                  icon: Cpu,
                  title: "High Concurrency Support",
                  desc: "Connect multiple threads simultaneously with HTTP and SOCKS5 support optimized for high-throughput automation.",
                },
                {
                  icon: CreditCard,
                  title: "Flexible Prepaid Wallet",
                  desc: "Pre-fund your virtual wallet balance and purchase proxies on demand with one click without repeating payment prompts.",
                },
                {
                  icon: Send,
                  title: "Direct Telegram Support",
                  desc: "Reach our engineering support team directly on Telegram or submit an authenticated ticket through your customer portal.",
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="p-6 rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black"
                  >
                    <div className="h-10 w-10 rounded-lg bg-[#245BDB]/10 dark:bg-[#245BDB]/15 border border-[#245BDB]/25 flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">{item.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-20 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                How to Get Started in 3 Steps
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-center">
                <div className="h-12 w-12 rounded-full bg-[#245BDB] text-white font-black text-lg flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-600/30">
                  1
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">Select Proxy Type & Country</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Choose between Residential or Static ISP proxies, select your target geography, and review real-time stock availability.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-center">
                <div className="h-12 w-12 rounded-full bg-[#1677FF] text-white font-black text-lg flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-500/30">
                  2
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">Pay via M-Pesa or Balance</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Complete payment via automated M-Pesa STK Push, Litecoin verification, or deduct immediately from your wallet balance.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-center">
                <div className="h-12 w-12 rounded-full bg-[#3B82F6] text-white font-black text-lg flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-400/30">
                  3
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">Access Credentials Instantly</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Your proxy string is immediately visible in your dashboard vault with one-click clipboard copying and tracking code.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SUPPORTED LOCATIONS */}
        {pricingPackages.length > 0 && (
          <section className="py-20 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-12">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Supported Geographic Locations
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Live rates dynamically queried from the Bambi Proxy pricing engine.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit text-xs font-semibold border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-slate-200"
                  asChild
                >
                  <Link href="/pricing">
                    View Complete Catalog
                    <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {pricingPackages.map((pkg) => (
                  <div
                    key={pkg._id.toString()}
                    className="p-5 rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:border-[#245BDB]/50 transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{pkg.country}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#181D29] text-slate-600 dark:text-slate-400 font-mono">
                          {pkg.countryCode}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Daily Duration • HTTP/SOCKS5
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold text-[#245BDB] dark:text-[#3B82F6]">
                        KES {(pkg.daily ?? 0).toLocaleString()}
                      </div>
                      <Link
                        href={`/buy?country=${encodeURIComponent(pkg.country)}`}
                        className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white flex items-center justify-end gap-1 mt-1"
                      >
                        <span>Select</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CUSTOMER REVIEWS MARQUEE */}
        <ReviewsMarqueeSection />

        {/* FREQUENTLY ASKED QUESTIONS */}
        <section className="py-20 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="w-full max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
            <div className="text-center max-w-xl mx-auto mb-14">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2">
                Need more information? Check our answers to common questions or consult our docs.
              </p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black p-5 sm:p-6"
                >
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] flex-shrink-0" />
                    <span>{faq.q}</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pl-6">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL PURCHASE CTA */}
        <section className="py-20 bg-white dark:bg-black border-b border-slate-200 dark:border-[#181D29]">
          <div className="w-full max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 md:px-10 lg:px-12 text-center">
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight uppercase mb-4">
              Ready to Upgrade Your Proxy Infrastructure?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto mb-8">
              Join businesses, scraping teams, and developers using Bambi Proxy for secure, high-speed, automated proxy provisioning.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Button
                size="lg"
                className="w-full sm:w-auto h-12 px-8 text-xs font-bold uppercase tracking-wider bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg shadow-xl shadow-blue-600/30"
                asChild
              >
                <Link href="/register">
                  Get Started Today
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-12 px-8 text-xs font-bold uppercase tracking-wider border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-white rounded-lg"
                asChild
              >
                <Link href="/support">Contact Support</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* PROFESSIONAL ENTERPRISE FOOTER */}
      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-14 text-slate-600 dark:text-slate-400 text-xs">
        <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <BrandLogo size="md" className="mb-4" />
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed mb-4">
                Bambi Proxy is a premier digital marketplace providing enterprise residential and static ISP proxies with automated delivery and secure local payment integrations.
              </p>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Official Domain: <span className="text-slate-800 dark:text-slate-300 font-mono">bambiproxy.com</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Products</div>
              <ul className="space-y-2">
                <li><Link href="/residential-proxies" className="hover:text-slate-900 dark:hover:text-white transition-colors">Residential Proxies</Link></li>
                <li><Link href="/static-isp-proxies" className="hover:text-slate-900 dark:hover:text-white transition-colors">Static ISP Proxies</Link></li>
                <li><Link href="/pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pricing Catalog</Link></li>
                <li><Link href="/buy" className="hover:text-slate-900 dark:hover:text-white transition-colors">Buy Proxies</Link></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Resources</div>
              <ul className="space-y-2">
                <li><Link href="/docs" className="hover:text-slate-900 dark:hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/reviews" className="hover:text-slate-900 dark:hover:text-white transition-colors">Customer Reviews</Link></li>
                <li><Link href="/docs/faq" className="hover:text-slate-900 dark:hover:text-white transition-colors">FAQ</Link></li>
                <li><Link href="/guides/getting-started" className="hover:text-slate-900 dark:hover:text-white transition-colors">Getting Started</Link></li>
                <li><Link href="/support" className="hover:text-slate-900 dark:hover:text-white transition-colors">Customer Support</Link></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Legal & Compliance</div>
              <ul className="space-y-2">
                <li><Link href="/terms" className="hover:text-slate-900 dark:hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/refund-policy" className="hover:text-slate-900 dark:hover:text-white transition-colors">Refund Policy</Link></li>
                <li><Link href="/replacement-policy" className="hover:text-slate-900 dark:hover:text-white transition-colors">Replacement Policy</Link></li>
                <li><Link href="/acceptable-use" className="hover:text-slate-900 dark:hover:text-white transition-colors">Acceptable Use</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-[#181D29] pt-8 mt-8 space-y-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>Independent Service Disclaimer:</strong> Bambi Proxy is an independent infrastructure proxy provider and is not affiliated with, endorsed by, or sponsored by Meta Platforms, Inc., Facebook, Instagram, Google, or any third-party social media or automation platform. All trademarks and registered trademarks are the property of their respective owners.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>Compliance Notice:</strong> All services provided by Bambi Proxy must be utilized in strict adherence to our Acceptable Use Policy and relevant international telecommunications and digital commerce laws. We strictly prohibit unauthorized scraping, credential stuffing, fraud, or network abuse.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-between pt-4 text-[11px] text-slate-500 dark:text-slate-400 gap-2">
              <div>© {new Date().getFullYear()} Bambi Proxy (bambiproxy.com). All rights reserved.</div>
              <div className="flex items-center gap-4">
                <a href="https://t.me/bambiproxy" target="_blank" rel="noopener noreferrer" className="hover:text-[#245BDB] dark:hover:text-[#3B82F6] flex items-center gap-1">
                  <Send className="h-3 w-3" />
                  <span>Telegram Community</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
