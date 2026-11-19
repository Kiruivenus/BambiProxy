import { getDb } from "@/lib/mongodb"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { ReviewsMarqueeSection } from "@/components/reviews-marquee"
import { PartnersMarquee } from "@/components/partners-marquee"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import {
  Zap,
  Server,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Check,
  Building2,
  Timer,
} from "lucide-react"
import Link from "next/link"
import type { Pricing } from "@/lib/types"

// Revalidate static ISP proxies catalog every 10 minutes on Vercel Edge CDN
export const revalidate = 600

export const metadata = {
  title: "Static ISP Proxies | Dedicated Residential ISP IP Addresses | Bambi Proxy",
  description:
    "Buy dedicated static residential and ISP proxies with fixed IP consistency, zero connection drops, and high trust scores. Instant M-Pesa automated provisioning.",
  keywords: [
    "static isp proxies",
    "static residential proxies",
    "dedicated isp proxy",
    "isp proxies kenya",
    "fixed ip proxy",
    "buy static proxy mpesa",
  ],
  alternates: {
    canonical: "https://bambiproxy.com/static-isp-proxies",
  },
  openGraph: {
    title: "Static ISP Proxies | Dedicated Residential IPs | Bambi Proxy",
    description:
      "Dedicated static residential and ISP proxies with fixed IP consistency and zero connection drops.",
    url: "https://bambiproxy.com/static-isp-proxies",
    type: "website",
  },
}

export default async function StaticIspProxiesPage() {
  let staticPricings: Pricing[] = []
  let availableStock = 0
  let distinctCountries: string[] = []

  try {
    const db = await getDb()
    const rawPricing = await db
      .collection("pricing")
      .find({ category: "static_isp" })
      .sort({ priceKES: 1 })
      .toArray()

    staticPricings = rawPricing.map((p) => ({
      _id: p._id.toString(),
      country: p.country,
      countryCode: p.countryCode || "",
      daily: p.daily || p.priceKES || 0,
      priceKES: p.priceKES || p.daily || 0,
      description: p.description,
      features: p.features || [],
      isPopular: p.isPopular || false,
      productType: p.productType || "proxy",
      category: "static_isp",
      durationDays: p.durationDays || 30,
      minQuantity: p.minQuantity || 1,
      isEnabled: p.isEnabled !== false,
      updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
    }))

    const now = new Date()
    availableStock = await db.collection("proxies").countDocuments({
      status: "available",
      expiresAt: { $gt: now },
      category: "static_isp",
    })

    const countries = await db.collection("proxies").distinct("country", {
      status: "available",
      expiresAt: { $gt: now },
      category: "static_isp",
    })
    distinctCountries = countries.filter(Boolean)
  } catch (err) {
    console.error("Error loading static ISP proxies data:", err)
  }

  const technicalSpecs = [
    {
      title: "Fixed Dedicated IPs",
      desc: "Your allocated IP never changes during your active rental term. Zero IP rotation ensures continuous cookie and session longevity.",
      icon: Server,
    },
    {
      title: "Tier-1 ISP Carrier ASNs",
      desc: "Hosted on carrier-grade subnets (e.g. AT&T, Comcast, Verizon, BT) to provide the trust score of a residential connection with datacenter speeds.",
      icon: Building2,
    },
    {
      title: "1 Gbps Unthrottled Uplink",
      desc: "Experience gigabit-class speeds, minimal packet loss, and low latency for streaming, bulk uploads, and automated workflows.",
      icon: Zap,
    },
    {
      title: "Automated Expiration Tracking",
      desc: "Real-time lease monitoring via your dashboard with advance renewal notifications to prevent accidental IP reassignment.",
      icon: Timer,
    },
  ]

  const useCases = [
    {
      name: "Long-term Social & Ad Accounts",
      desc: "Protect sensitive Facebook Ads Manager, TikTok Agency accounts, and Stripe dashboards with a persistent, clean IP.",
    },
    {
      name: "E-Commerce Store Administration",
      desc: "Manage Shopify, Amazon Seller Central, Etsy, and eBay accounts without triggering security lockdowns from IP hops.",
    },
    {
      name: "Fintech & Banking Portals",
      desc: "Consistent geolocation and ASN integrity satisfy stringent fraud prevention algorithms on PayPal, Stripe, and Wise.",
    },
    {
      name: "Persistent Headless Automation",
      desc: "Run background daemons, bots, and monitoring agents with uninterrupted TCP sessions that never disconnect midway.",
    },
  ]

  const faqs = [
    {
      q: "What is the difference between Residential and Static ISP proxies?",
      a: "Standard residential proxies may rotate or cycle periodically depending on peer availability. Static ISP proxies are permanently assigned to you with 100% uptime on enterprise ISP networks for the entire duration of your subscription.",
    },
    {
      q: "Are these proxies dedicated exclusively to me?",
      a: "Yes. Once allocated, your static ISP proxy IP is assigned exclusively to your customer account and will not be shared with any other client for the duration of your lease.",
    },
    {
      q: "Can I renew my static IP address before it expires?",
      a: "Yes. You can renew your static ISP proxy directly from your dashboard before expiration, preserving the exact same IP address and credentials.",
    },
    {
      q: "Do you support city or state targeting for Static ISP proxies?",
      a: "Where inventory allows, we provide specific city and state targeting (e.g., USA New York, Los Angeles, Chicago). Available regions are displayed in real time during checkout.",
    },
  ]

  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-20">
        {/* Hero Section */}
        <section className="relative px-4 sm:px-6 md:px-12 lg:px-20 py-16 md:py-24 border-b border-slate-200 dark:border-[#181D29] overflow-hidden bg-white dark:bg-black">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(22,119,255,0.12),rgba(255,255,255,0))] pointer-events-none" />

          <div className="relative max-w-6xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 text-xs font-semibold text-[#245BDB] dark:text-blue-400">
              <Server className="h-3.5 w-3.5 text-[#1677FF]" />
              <span>DEDICATED STATIC RESIDENTIAL / ISP NETWORKS</span>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight font-sans text-slate-900 dark:text-white">
              Static ISP Proxies with{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#3B82F6]">
                Uncompromising Stability
              </span>
            </h1>

            <p className="max-w-3xl mx-auto text-slate-600 dark:text-slate-300 text-sm sm:text-base md:text-lg leading-relaxed">
              Permanent residential IP addresses backed by leading internet service providers.
              The speed of datacenter connections with the untouchable trust score of genuine residential ASNs.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Link href="/buy?category=static_isp">
                <Button className="h-12 px-8 text-sm font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] flex items-center gap-2">
                  <span>GET STATIC ISP PROXIES</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button
                  variant="outline"
                  className="h-12 px-7 text-sm font-semibold rounded-xl border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-all"
                >
                  COMPARE ALL PLANS
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 max-w-4xl mx-auto">
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">In-Stock Dedicated IPs</p>
                <p className="text-2xl font-extrabold text-[#245BDB] dark:text-blue-400 mt-1">{availableStock.toLocaleString()}+</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Available
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Available Regions</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{distinctCountries.length || 10}+</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Tier-1 Countries</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Session Longevity</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">24/7 Fixed</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Zero Rotation</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Bandwidth</p>
                <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">Unlimited</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">No Overage Fees</p>
              </div>
            </div>
          </div>
        </section>

        {/* Trusted Anti-Detect & Automation Partners */}
        <PartnersMarquee />

        {/* Technical Architecture */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-20 py-16 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Engineered for Longevity</h2>
              <h3 className="text-2xl sm:text-4xl font-extrabold font-sans text-slate-900 dark:text-white">
                Dedicated ISP Infrastructure
              </h3>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
                Eliminate sudden disconnections, suspicious ASN flags, and IP changes that trigger account checkpoints.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {technicalSpecs.map((spec) => {
                const Icon = spec.icon
                return (
                  <Card key={spec.title} className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white hover:border-[#245BDB]/50 transition-all">
                    <CardHeader className="pb-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-500/10 dark:bg-black border border-blue-500/20 dark:border-[#181D29] flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] mb-3">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base font-bold">{spec.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{spec.desc}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* Database Pricing Section */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-20 py-16 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Static ISP Offerings</p>
                <h3 className="text-2xl sm:text-3xl font-extrabold font-sans mt-1 text-slate-900 dark:text-white">Dedicated ISP Plans</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
                  Fixed IP addresses with 100% dedicated allocation and automatic lease renewal options.
                </p>
              </div>
              <Link href="/buy?category=static_isp">
                <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold px-5 h-10 rounded-lg">
                  Order Static Proxies
                </Button>
              </Link>
            </div>

            {staticPricings.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center text-slate-500 dark:text-slate-400">
                <p>No dedicated static ISP packages currently listed. Contact our enterprise sales team or check back soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {staticPricings.map((pkg) => (
                  <Card
                    key={String(pkg._id)}
                    className={`bg-white dark:bg-black border text-slate-900 dark:text-white relative flex flex-col justify-between transition-all ${
                      pkg.isPopular ? "border-[#245BDB] shadow-lg shadow-blue-600/10" : "border-slate-200 dark:border-[#181D29] hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    {pkg.isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#245BDB] text-white text-[10px] font-extrabold uppercase px-3 py-0.5 rounded-full tracking-wider">
                        Most Popular
                      </div>
                    )}
                    <CardHeader className="pt-6">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-bold">{pkg.country}</CardTitle>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-500/10 text-[#245BDB] dark:text-blue-400 border border-blue-500/20">
                          {pkg.durationDays || 30} Days Dedicated
                        </span>
                      </div>
                      <CardDescription className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {pkg.description || "Dedicated Static ISP IP address with unmetered bandwidth."}
                      </CardDescription>
                      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#181D29]">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Price per Dedicated IP</p>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-2xl font-extrabold text-slate-900 dark:text-white">KES {(pkg.priceKES ?? pkg.daily ?? 0).toLocaleString()}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">/ term</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                        {pkg.features && pkg.features.length > 0 ? (
                          pkg.features.map((feat: string, idx: number) => (
                            <div key={idx} className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>Dedicated Static IP (No Sharing)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>Unlimited Bandwidth & Sessions</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>Clean Tier-1 Residential ISP ASN</span>
                            </div>
                          </>
                        )}
                      </div>

                      <Link href={`/buy?category=static_isp&country=${encodeURIComponent(pkg.country)}`} className="block pt-2">
                        <Button className="w-full h-10 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg">
                          ACQUIRE DEDICATED IP
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Use Cases */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-20 py-16 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Long-Term Workflows</h2>
              <h3 className="text-2xl sm:text-4xl font-extrabold font-sans text-slate-900 dark:text-white">Ideal Use Cases</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {useCases.map((useCase) => (
                <div key={useCase.name} className="p-6 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] space-y-2">
                  <div className="flex items-center gap-2 text-[#245BDB] dark:text-blue-400 font-bold text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    <h4>{useCase.name}</h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{useCase.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-20 py-16 border-b border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
          <div className="max-w-4xl mx-auto space-y-10">
            <div className="text-center space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Got Questions?</h2>
              <h3 className="text-2xl sm:text-3xl font-extrabold font-sans text-slate-900 dark:text-white">Frequently Asked Questions</h3>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, idx) => (
                <div key={idx} className="p-5 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[#245BDB] dark:text-blue-400 shrink-0" />
                    <span>{faq.q}</span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-6">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <ReviewsMarqueeSection />

        {/* CTA Bar */}
        <section className="px-4 sm:px-6 md:px-12 lg:px-20 py-16 bg-white dark:bg-black text-center">
          <div className="max-w-3xl mx-auto space-y-6">
            <h3 className="text-2xl sm:text-4xl font-extrabold font-sans text-slate-900 dark:text-white">
              Deploy Your Static ISP Proxies Instantly
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Dedicated IPs allocated automatically with immediate dashboard delivery.
            </p>
            <div className="flex justify-center gap-4">
              <Link href="/buy?category=static_isp">
                <Button className="h-11 px-8 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg shadow-md shadow-blue-600/30">
                  RESERVE STATIC IPS NOW
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <BrandLogo size="sm" />
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Premium residential and static ISP proxies with instant automated delivery.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Products</p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/residential-proxies" className="hover:text-slate-900 dark:hover:text-white">Residential Proxies</Link></li>
              <li><Link href="/static-isp-proxies" className="hover:text-slate-900 dark:hover:text-white">Static ISP Proxies</Link></li>
              <li><Link href="/pricing" className="hover:text-slate-900 dark:hover:text-white">Pricing Plans</Link></li>
              <li><Link href="/buy" className="hover:text-slate-900 dark:hover:text-white">Buy Proxies</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Support & Docs</p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/docs" className="hover:text-slate-900 dark:hover:text-white">Documentation</Link></li>
              <li><Link href="/support" className="hover:text-slate-900 dark:hover:text-white">Customer Support</Link></li>
              <li><a href="https://t.me/bambiproxy" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 dark:hover:text-white">Telegram Channel</a></li>
              <li><Link href="/contact" className="hover:text-slate-900 dark:hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Legal</p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/terms" className="hover:text-slate-900 dark:hover:text-white">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-slate-900 dark:hover:text-white">Refund Policy</Link></li>
              <li><Link href="/replacement-policy" className="hover:text-slate-900 dark:hover:text-white">Replacement Policy</Link></li>
              <li><Link href="/acceptable-use" className="hover:text-slate-900 dark:hover:text-white">Acceptable Use</Link></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-8 pt-8 border-t border-slate-200 dark:border-[#181D29] text-center space-y-3">
          <p className="text-[11px] text-slate-500 max-w-4xl mx-auto leading-relaxed">
            Disclaimer: Bambi Proxy (bambiproxy.com) is an independent provider of network infrastructure and proxy services.
            Bambi Proxy is NOT affiliated with, endorsed by, or sponsored by Meta Platforms, Inc., Facebook, Instagram, or WhatsApp.
            All product names, logos, and brands are property of their respective owners.
          </p>
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
