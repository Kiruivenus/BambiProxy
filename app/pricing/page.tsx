import { getDb } from "@/lib/mongodb"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { PricingView } from "./pricing-view"
import type { Pricing } from "@/lib/types"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"
import Link from "next/link"

// Revalidate pricing catalog every 10 minutes on Vercel Edge CDN
export const revalidate = 600

export const metadata = {
  title: "Proxy Pricing & Plans | Buy Residential & ISP Proxies with M-Pesa",
  description:
    "Official pricing catalog for Bambi Proxy. Compare transparent rates for Facebook Marketplace, Premium Residential, and Static ISP proxies. Instant automated delivery via M-Pesa and Crypto.",
  keywords: [
    "proxy pricing",
    "cheap proxies kenya",
    "buy proxies mpesa",
    "residential proxy pricing",
    "static isp proxy cost",
    "facebook marketplace proxy price",
    "bambi proxy rates",
  ],
  alternates: {
    canonical: "https://bambiproxy.com/pricing",
  },
  openGraph: {
    title: "Proxy Pricing & Plans | Bambi Proxy",
    description:
      "Transparent pricing for Facebook Marketplace, Dedicated Residential, and Static ISP Proxies. Instant automated delivery via M-Pesa.",
    url: "https://bambiproxy.com/pricing",
    type: "website",
  },
}

export default async function PricingPage() {
  let pricingPackages: Pricing[] = []
  let packages: ProxyPackage[] = []
  let kesToUsdRate = 130

  try {
    const db = await getDb()
    const [rawPricing, rawPackages, settings] = await Promise.all([
      db.collection("pricing").find({ isEnabled: { $ne: false } }).sort({ priceKES: 1 }).toArray(),
      db.collection("proxy_packages").find({ isEnabled: { $ne: false } }).sort({ sortOrder: 1, totalUsd: 1 }).toArray(),
      db.collection("website_settings").findOne({}),
    ])

    if (settings?.kesToUsdRate) {
      kesToUsdRate = settings.kesToUsdRate
    }

    pricingPackages = rawPricing.map((p) => ({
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
      durationDays: p.durationDays || (p.category === "static_isp" ? 30 : 1),
      minQuantity: p.minQuantity || 1,
      isEnabled: p.isEnabled !== false,
      updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
    }))

    if (rawPackages.length > 0) {
      packages = rawPackages.map((p) => ({
        ...p,
        packageId: p.packageId || (p._id ? String(p._id) : ""),
        totalKes: p.totalKes || Math.round((p.totalUsd || 0) * kesToUsdRate),
      })) as ProxyPackage[]
    } else {
      packages = [
        ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
        ...DEFAULT_STATIC_ISP_GB_PACKAGES,
        ...DEFAULT_FB_MARKETPLACE_PACKAGES,
      ]
    }
  } catch (err) {
    console.error("Error loading pricing page data:", err)
    packages = [
      ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
      ...DEFAULT_STATIC_ISP_GB_PACKAGES,
      ...DEFAULT_FB_MARKETPLACE_PACKAGES,
    ]
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-[#00E5FF] px-3.5 py-1 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/20 shadow-[0_0_15px_rgba(0,229,255,0.2)]">
              Official Pricing Dashboard
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight font-sans text-white">
              BAMBI PROXY{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#00E5FF]">
                PRICING
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Select your preferred package, compare rates, and proceed to instant automated provisioning.
            </p>
          </div>

          <PricingView
            initialPricings={pricingPackages}
            packages={packages}
            kesToUsdRate={kesToUsdRate}
          />
        </div>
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
