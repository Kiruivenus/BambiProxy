import { getDb } from "@/lib/mongodb"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { ReviewsMarqueeSection } from "@/components/reviews-marquee"
import { PartnersMarquee } from "@/components/partners-marquee"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import {
  Globe,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  HelpCircle,
  Network,
  Activity,
  Check,
} from "lucide-react"
import Link from "next/link"
import type { Pricing } from "@/lib/types"

// Revalidate residential proxies catalog every 10 minutes on Vercel Edge CDN
export const revalidate = 600

export const metadata = {
  title: "Premium Residential Proxies Kenya | Buy Residential IPs with M-Pesa",
  description:
    "100% private, dedicated residential proxies with clean ISP ASN pools, dual HTTP/SOCKS5 support, and instant automated M-Pesa delivery. Best for automation, web scraping, and multi-account management.",
  keywords: [
    "residential proxies",
    "residential proxies kenya",
    "buy residential proxies",
    "dedicated residential proxy",
    "clean residential ips",
    "mpesa residential proxies",
  ],
  alternates: {
    canonical: "https://bambiproxy.com/residential-proxies",
  },
  openGraph: {
    title: "Premium Residential Proxies Kenya | Bambi Proxy",
    description:
      "100% private, dedicated residential proxies with clean ASN pools and instant automated M-Pesa delivery.",
    url: "https://bambiproxy.com/residential-proxies",
    type: "website",
  },
}

export default async function ResidentialProxiesPage() {
  let residentialPricings: Pricing[] = []
  let availableStock = 0
  let distinctCountries: string[] = []

  try {
    const db = await getDb()
    const rawPricing = await db
      .collection("pricing")
      .find({
        $or: [
          { category: "residential" },
          { category: { $exists: false } },
          { category: null as any },
        ],
      })
      .sort({ priceKES: 1 })
      .toArray()

    residentialPricings = rawPricing.map((p) => ({
      _id: p._id.toString(),
      country: p.country,
      countryCode: p.countryCode || "",
      daily: p.daily || p.priceKES || 0,
      priceKES: p.priceKES || p.daily || 0,
      description: p.description,
      features: p.features || [],
      isPopular: p.isPopular || false,
      productType: p.productType || "proxy",
      category: p.category || "residential",
      durationDays: p.durationDays || 1,
      minQuantity: p.minQuantity || 1,
      isEnabled: p.isEnabled !== false,
      updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
    }))

    const now = new Date()
    availableStock = await db.collection("proxies").countDocuments({
      status: "available",
      expiresAt: { $gt: now },
      $or: [
        { category: "residential" },
        { category: { $exists: false } },
        { category: null as any },
      ],
    })

    const countries = await db.collection("proxies").distinct("country", {
      status: "available",
      expiresAt: { $gt: now },
      $or: [
        { category: "residential" },
        { category: { $exists: false } },
        { category: null as any },
      ],
    })
    distinctCountries = countries.filter(Boolean)
  } catch (err) {
    console.error("Error loading residential proxies data:", err)
  }

  const technicalSpecs = [
    {
      title: "Real Residential ASNs",
      desc: "Traffic routed through genuine residential internet service providers (ISPs) worldwide, bypassing proxy detection and bot filters.",
      icon: Network,
    },
    {
      title: "Dual Protocol Support",
      desc: "Full compatibility with both high-performance HTTP(S) and raw SOCKS5 protocols for browser profiles and automated bots.",
      icon: Layers,
    },
    {
      title: "Sticky & Rotating Sessions",
      desc: "Maintain sticky sessions up to 24 hours per assigned proxy, or rotate upon request for scraping and bulk workflows.",
      icon: Cpu,
    },
    {
      title: "99.9% Core Uptime",
      desc: "Monitored infrastructure guarantees dependable, continuous connection stability with sub-100ms response times.",
      icon: Activity,
    },
  ]

  const useCases = [
    {
      name: "Multi-Account Social Management",
      desc: "Run Facebook, TikTok, Instagram, and Reddit accounts safely with clean, isolated residential IP footprints.",
    },
    {
      name: "E-Commerce & Market Arbitrage",
      desc: "Track localized marketplace pricing, manage Amazon/eBay seller stores, and inspect competitor storefronts without bans.",
    },
    {
      name: "Web Scraping & Data Extraction",
      desc: "Gather search engine results, travel aggregations, and competitive intelligence with zero CAPTCHA interruptions.",
    },
    {
      name: "Sneaker & Limited Release Bots",
      desc: "Low-latency connections designed for high-concurrency checkout bots on Shopify, Nike SNKRS, and Footsites.",
    },
  ]

  const faqs = [
    {
      q: "What protocols do Bambi Proxy residential proxies support?",
      a: "Our residential proxies support both HTTP/HTTPS and SOCKS5 protocols. You receive credentials in IP:Port:User:Pass format ready for any browser, anti-detect tool, or automation script.",
    },
    {
      q: "How fast are proxies delivered after purchase?",
      a: "Delivery is 100% automated and instantaneous. Once your M-Pesa or Wallet payment is confirmed, proxies are immediately allocated and visible in your customer dashboard.",
    },
    {
      q: "Can I use these proxies with anti-detect browsers?",
      a: "Yes. Bambi Proxy is fully tested and verified with AdsPower, Dolphin{anty}, Multilogin, GoLogin, Incogniton, and Kameleo.",
    },
    {
      q: "What is your replacement policy if an IP is offline?",
      a: "Our automated tester verifies all proxies prior to delivery. If any allocated proxy fails within the initial warranty window, you can request an instant replacement directly through your dashboard.",
    },
  ]

  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-20">
        {/* Hero Section */}
        <section className="relative px-4 sm:px-6 md:px-12 lg:px-20 py-16 md:py-24 border-b border-slate-200 dark:border-[#181D29] overflow-hidden bg-white dark:bg-black">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(36,91,219,0.12),rgba(255,255,255,0))] pointer-events-none" />

          <div className="relative max-w-6xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 text-xs font-semibold text-[#245BDB] dark:text-blue-400">
              <Globe className="h-3.5 w-3.5 text-[#245BDB]" />
              <span>GENUINE RESIDENTIAL PEER NETWORK</span>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight font-sans text-slate-900 dark:text-white">
              Premium Residential Proxies for{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#3B82F6]">
                High-Volume Operations
              </span>
            </h1>

            <p className="max-w-3xl mx-auto text-slate-600 dark:text-slate-300 text-sm sm:text-base md:text-lg leading-relaxed">
              Unblock geographic restrictions with authentic residential IPs. Built for seamless anti-detect browsing,
              large-scale web scraping, e-commerce verification, and high-concurrency tasks.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Link href="/buy?category=residential">
                <Button className="h-12 px-8 text-sm font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] flex items-center gap-2">
                  <span>BUY RESIDENTIAL PROXIES</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button
                  variant="outline"
                  className="h-12 px-7 text-sm font-semibold rounded-xl border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-all"
                >
                  VIEW FULL PRICING
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 max-w-4xl mx-auto">
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">In-Stock Proxies</p>
                <p className="text-2xl font-extrabold text-[#245BDB] dark:text-blue-400 mt-1">{availableStock.toLocaleString()}+</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center justify-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Available
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Active Regions</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{distinctCountries.length || 15}+</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Global Coverage</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Protocol Support</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">HTTP / SOCKS5</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Dual Mode</p>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center">
                <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">Delivery Speed</p>
                <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">Instant</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Automated Allocation</p>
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
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Engineered for Reliability</h2>
              <h3 className="text-2xl sm:text-4xl font-extrabold font-sans text-slate-900 dark:text-white">
                Enterprise Residential Infrastructure
              </h3>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
                Every IP is checked against real-time spam databases and latency thresholds before allocation.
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
                <p className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Transparent Pricing</p>
                <h3 className="text-2xl sm:text-3xl font-extrabold font-sans mt-1 text-slate-900 dark:text-white">Available Residential Packages</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
                  Pricing directly synchronized from our live catalog. Instant delivery upon payment.
                </p>
              </div>
              <Link href="/buy?category=residential">
                <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold px-5 h-10 rounded-lg">
                  Order Custom Quantity
                </Button>
              </Link>
            </div>

            {residentialPricings.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] text-center text-slate-500 dark:text-slate-400">
                <p>No residential proxy packages currently published. Please check back shortly or contact support.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {residentialPricings.map((pkg) => (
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
                          {pkg.durationDays || 1} Day Access
                        </span>
                      </div>
                      <CardDescription className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {pkg.description || "Authentic residential proxy IP with instant automated allocation."}
                      </CardDescription>
                      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#181D29]">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Price per Proxy</p>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-2xl font-extrabold text-slate-900 dark:text-white">KES {(pkg.priceKES ?? pkg.daily ?? 0).toLocaleString()}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">/ day</span>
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
                              <span>Clean Residential ASN IP</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>HTTP & SOCKS5 Protocol</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                              <span>Instant Automated Delivery</span>
                            </div>
                          </>
                        )}
                      </div>

                      <Link href={`/buy?category=residential&country=${encodeURIComponent(pkg.country)}`} className="block pt-2">
                        <Button className="w-full h-10 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg">
                          SELECT PACKAGE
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
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF]">Versatile Applications</h2>
              <h3 className="text-2xl sm:text-4xl font-extrabold font-sans text-slate-900 dark:text-white">Tested Use Cases</h3>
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
              Ready to Upgrade Your Proxy Infrastructure?
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Instant automated delivery via M-Pesa or Wallet Balance. Test with zero risk today.
            </p>
            <div className="flex justify-center gap-4">
              <Link href="/buy?category=residential">
                <Button className="h-11 px-8 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg shadow-md shadow-blue-600/30">
                  GET RESIDENTIAL PROXIES NOW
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
