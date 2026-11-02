"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Check, ArrowRight, Globe, Server, ShoppingBag, ShieldCheck, Zap, Sparkles } from "lucide-react"
import type { Pricing } from "@/lib/types"
import { ProxyPackageMatrix } from "@/components/proxy-package-matrix"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"

interface PricingViewProps {
  initialPricings: Pricing[]
  packages?: ProxyPackage[]
  kesToUsdRate?: number
}

export function PricingView({
  initialPricings,
  packages = [],
  kesToUsdRate = 130,
}: PricingViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "residential" | "static_isp" | "fb_marketplace"
  >("residential")

  // Fallback to defaults if no DB packages returned
  const residentialPackages =
    packages.filter((p) => !p.category || p.category === "residential").length > 0
      ? packages.filter((p) => !p.category || p.category === "residential")
      : DEFAULT_RESIDENTIAL_IP_PACKAGES

  const staticIspPackages =
    packages.filter((p) => p.category === "static_isp").length > 0
      ? packages.filter((p) => p.category === "static_isp")
      : DEFAULT_STATIC_ISP_GB_PACKAGES

  const fbPricings = initialPricings.filter((p) => p.category === "fb_marketplace")

  const comparisonFeatures = [
    { name: "IP Type", residential: "Dynamic / Rotating Peer Pool", staticIsp: "Fixed Dedicated ISP Datacenter" },
    { name: "Package Metric", residential: "Individual IP Quotas (5 to 200 IPs)", staticIsp: "Dedicated High-Speed IPs" },
    { name: "Base Price", residential: "$2.00 per IP Flat Across Packages", staticIsp: "From $1.50 per Dedicated IP" },
    { name: "ASN Trust Score", residential: "Real Residential (Tier 1)", staticIsp: "Datacenter/ISP Carrier" },
    { name: "Session Longevity", residential: "Up to 24 hours sticky", staticIsp: "Permanent (24/7 dedicated 30 days)" },
    { name: "Protocols", residential: "HTTP / HTTPS / SOCKS5 Dual", staticIsp: "HTTP / HTTPS / SOCKS5 Dual" },
    { name: "Bandwidth Quota", residential: "Unmetered standard", staticIsp: "Unlimited 1 Gbps port" },
    { name: "Subnet Diversity", residential: "Millions of global IPs", staticIsp: "Dedicated clean subnets" },
    { name: "Anti-Detect Browser Ready", residential: "Yes (All profiles)", staticIsp: "Yes (High durability)" },
    { name: "Instant Allocation", residential: "Immediate (<5 seconds)", staticIsp: "Immediate (<5 seconds)" },
  ]

  return (
    <div className="space-y-12">
      {/* 3. PACKAGE CATEGORY SELECTOR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-2 sm:p-2.5 rounded-2xl bg-[#0D1017] border border-[#1E2433] max-w-2xl mx-auto shadow-md">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 w-full">
          {/* CATEGORY 1: PREMIUM RESIDENTIAL PROXY */}
          <button
            type="button"
            onClick={() => setSelectedCategory("residential")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
              selectedCategory === "residential"
                ? "bg-[#245BDB] text-white shadow-lg shadow-blue-600/30 ring-2 ring-[#00E5FF]/40"
                : "text-slate-400 hover:text-white hover:bg-[#141824]"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span className="truncate">Premium Residential</span>
          </button>

          {/* CATEGORY 2: STATIC RESIDENTIAL / ISP PROXY */}
          <button
            type="button"
            onClick={() => setSelectedCategory("static_isp")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
              selectedCategory === "static_isp"
                ? "bg-[#00E5FF] text-black shadow-lg shadow-cyan-500/30 ring-2 ring-[#00E5FF]"
                : "text-slate-400 hover:text-white hover:bg-[#141824]"
            }`}
          >
            <Server className="h-3.5 w-3.5" />
            <span className="truncate">Static ISP</span>
          </button>

          {/* CATEGORY 3: FB MARKETPLACE */}
          <button
            type="button"
            onClick={() => setSelectedCategory("fb_marketplace")}
            className={`col-span-2 sm:col-span-1 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
              selectedCategory === "fb_marketplace"
                ? "bg-[#1877F2] text-white shadow-lg shadow-blue-500/30"
                : "text-slate-400 hover:text-white hover:bg-[#141824]"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="truncate">FB Marketplace</span>
          </button>
        </div>
      </div>

      {/* 4. PREMIUM RESIDENTIAL PROXY — 21 PRICING CARDS */}
      {selectedCategory === "residential" && (
        <div className="space-y-4">
          <ProxyPackageMatrix
            category="residential"
            packages={residentialPackages}
            kesToUsdRate={kesToUsdRate}
            ctaMode="link"
          />
        </div>
      )}

      {/* 8. STATIC RESIDENTIAL / ISP PROXY CATEGORY — MATCHING CARDS */}
      {selectedCategory === "static_isp" && (
        <div className="space-y-4">
          <ProxyPackageMatrix
            category="static_isp"
            packages={staticIspPackages}
            kesToUsdRate={kesToUsdRate}
            ctaMode="link"
          />
        </div>
      )}

      {/* FB MARKETPLACE PROXIES */}
      {selectedCategory === "fb_marketplace" && (
        <div className="space-y-6">
          <div className="bg-[#11141D] border border-[#1D2230] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1877F2] animate-pulse" />
                <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white">
                  FACEBOOK MARKETPLACE DEDICATED PROXIES
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Clean unused residential proxies dedicated for Facebook Marketplace posting and outreach. State & city targeting.
              </p>
            </div>
            <Link href="/buy?category=fb_marketplace">
              <Button className="bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-black uppercase px-4 h-9 rounded-xl">
                Browse Marketplace Proxies
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {fbPricings.map((pkg) => (
              <Card
                key={String(pkg._id)}
                className="bg-[#11141C] border border-[#1E2433] hover:border-[#1877F2] text-white rounded-2xl transition-all shadow-sm flex flex-col justify-between"
              >
                <CardHeader className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base font-black text-white">{pkg.country}</CardTitle>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-[#1877F2]/20 text-[#1877F2] border border-[#1877F2]/30">
                      Marketplace
                    </span>
                  </div>
                  <CardDescription className="text-xs text-slate-400 mt-2">
                    {pkg.description || "Clean unused residential IP for Facebook Marketplace listing activities."}
                  </CardDescription>

                  <div className="mt-4 pt-3 border-t border-[#1C2230] flex items-baseline justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Price</p>
                      <div className="text-2xl font-black text-[#00E5FF]">
                        KES {(pkg.daily || pkg.priceKES || 0).toLocaleString()}
                        <span className="text-xs text-slate-400 font-normal"> / IP</span>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-400">
                      ≈ ${((pkg.daily || pkg.priceKES || 0) / kesToUsdRate).toFixed(2)} USD
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <Link
                    href={`/buy?category=fb_marketplace&country=${encodeURIComponent(pkg.country)}`}
                    className="block"
                  >
                    <Button className="w-full h-10 text-xs font-black uppercase tracking-wider bg-[#1877F2] hover:bg-[#166FE5] text-white rounded-xl shadow-md">
                      <span>ORDER NOW</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Trust & Guarantee Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        <div className="bg-[#11141C] border border-[#1E2433] rounded-2xl p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#245BDB]/20 text-[#00E5FF] flex items-center justify-center shrink-0 border border-[#245BDB]/40">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Instant Automated Delivery</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Provisioned in seconds via M-Pesa, Wallet, or Crypto.</p>
          </div>
        </div>

        <div className="bg-[#11141C] border border-[#1E2433] rounded-2xl p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/40">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white">99.9% Uptime SLA</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">High success connection rates across all pool endpoints.</p>
          </div>
        </div>

        <div className="bg-[#11141C] border border-[#1E2433] rounded-2xl p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center shrink-0 border border-[#00E5FF]/40">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Dedicated Replacement</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Admin-backed replacement guarantee on verified bad proxies.</p>
          </div>
        </div>
      </div>

      {/* Feature Comparison Matrix */}
      <div className="max-w-4xl mx-auto pt-8 space-y-4">
        <div className="text-center space-y-1.5">
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
            Feature Comparison
          </h3>
          <p className="text-xs text-slate-400">
            Compare Premium Residential vs Dedicated Static ISP Proxies
          </p>
        </div>

        <div className="rounded-2xl bg-[#11141C] border border-[#1E2433] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#141824] border-b border-[#1E2433] text-slate-300 font-black uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 sm:p-4">Capability</th>
                  <th className="p-3.5 sm:p-4 text-[#00E5FF]">Residential Proxies</th>
                  <th className="p-3.5 sm:p-4 text-[#245BDB]">Static ISP Proxies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B212E] text-slate-300">
                {comparisonFeatures.map((row) => (
                  <tr key={row.name} className="hover:bg-[#161B29] transition-colors">
                    <td className="p-3.5 sm:p-4 font-bold text-white">{row.name}</td>
                    <td className="p-3.5 sm:p-4 font-medium">{row.residential}</td>
                    <td className="p-3.5 sm:p-4 font-medium">{row.staticIsp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}