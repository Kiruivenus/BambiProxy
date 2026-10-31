"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Check, ArrowRight, Globe, Server, ShoppingBag } from "lucide-react"
import type { Pricing } from "@/lib/types"

interface PricingViewProps {
  initialPricings: Pricing[]
  kesToUsdRate?: number
}

export function PricingView({ initialPricings, kesToUsdRate = 130 }: PricingViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<"all" | "fb_marketplace" | "residential" | "static_isp">("all")
  const [currency, setCurrency] = useState<"KES" | "USD">("KES")

  const filteredPricings = initialPricings.filter((p) => {
    if (selectedCategory === "all") return true
    if (selectedCategory === "fb_marketplace") return p.category === "fb_marketplace"
    if (selectedCategory === "residential") return !p.category || p.category === "residential"
    if (selectedCategory === "static_isp") return p.category === "static_isp"
    return true
  })

  const formatPrice = (kes: number) => {
    if (currency === "USD") {
      const usd = (kes / kesToUsdRate).toFixed(2)
      return `$${usd}`
    }
    return `KES ${kes.toLocaleString()}`
  }

  const comparisonFeatures = [
    { name: "IP Type", residential: "Dynamic / Rotating Peer", staticIsp: "Fixed Dedicated ISP" },
    { name: "ASN Trust Score", residential: "Real Residential (Tier 1)", staticIsp: "Datacenter/ISP Carrier" },
    { name: "Session Longevity", residential: "Up to 24 hours sticky", staticIsp: "Permanent (24/7 dedicated)" },
    { name: "Protocols", residential: "HTTP / HTTPS / SOCKS5", staticIsp: "HTTP / HTTPS / SOCKS5" },
    { name: "Bandwidth Quota", residential: "Unmetered standard", staticIsp: "Unlimited 1 Gbps port" },
    { name: "Subnet Diversity", residential: "Millions of global IPs", staticIsp: "Dedicated clean subnets" },
    { name: "Anti-Detect Browser Ready", residential: "Yes (All profiles)", staticIsp: "Yes (High durability)" },
    { name: "Instant Allocation", residential: "Immediate (<5 seconds)", staticIsp: "Immediate (<5 seconds)" },
  ]

  return (
    <div className="space-y-16">
      {/* Category & Currency Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] w-full md:w-auto">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#245BDB] text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            All Products
          </button>
          <button
            onClick={() => setSelectedCategory("fb_marketplace")}
            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === "fb_marketplace"
                ? "bg-[#245BDB] text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            FB Marketplace
          </button>
          <button
            onClick={() => setSelectedCategory("residential")}
            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === "residential"
                ? "bg-[#16A34A] text-white shadow-md shadow-emerald-600/30"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Premium Residential
          </button>
          <button
            onClick={() => setSelectedCategory("static_isp")}
            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === "static_isp"
                ? "bg-[#D97706] text-white shadow-md shadow-amber-600/30"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Static ISP
          </button>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto px-2">
          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Currency:</span>
          <div className="flex items-center bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] rounded-lg p-0.5">
            <button
              onClick={() => setCurrency("KES")}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                currency === "KES"
                  ? "bg-[#245BDB] text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              KES
            </button>
            <button
              onClick={() => setCurrency("USD")}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                currency === "USD"
                  ? "bg-[#245BDB] text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              USD
            </button>
          </div>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      {filteredPricings.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] text-center max-w-lg mx-auto text-slate-500 dark:text-slate-400">
          <p>No pricing plans found for the selected category. Please check back shortly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {filteredPricings.map((pkg) => {
            const isStatic = pkg.category === "static_isp"
            const isFb = pkg.category === "fb_marketplace"
            const catParam = isStatic ? "static_isp" : isFb ? "fb_marketplace" : "residential"
            return (
              <Card
                key={String(pkg._id)}
                className={`bg-white dark:bg-[#0B0D12] border text-slate-900 dark:text-white relative flex flex-col justify-between transition-all hover:scale-[1.01] ${
                  pkg.isPopular
                    ? "border-[#245BDB] shadow-xl shadow-blue-600/10 ring-1 ring-[#245BDB]/50"
                    : "border-slate-200 dark:border-[#181D29] hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                {pkg.isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#245BDB] text-white text-[10px] font-extrabold uppercase px-3 py-0.5 rounded-full tracking-wider shadow">
                    Most Popular
                  </div>
                )}
                <CardHeader className="pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-blue-500/10 dark:bg-[#11151D] border border-blue-500/20 dark:border-[#181D29] flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6] shrink-0">
                        {isStatic ? (
                          <Server className="h-4 w-4 text-amber-500" />
                        ) : isFb ? (
                          <ShoppingBag className="h-4 w-4 text-[#2E90FA]" />
                        ) : (
                          <Globe className="h-4 w-4 text-emerald-500" />
                        )}
                      </div>
                      <CardTitle className="text-base font-bold truncate">{pkg.country}</CardTitle>
                    </div>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded shrink-0 border ${
                        isStatic
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                          : isFb
                            ? "bg-blue-500/10 text-[#245BDB] dark:text-blue-400 border-blue-500/20"
                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      }`}
                    >
                      {isStatic ? "Static ISP" : isFb ? "FB Marketplace" : "Residential"}
                    </span>
                  </div>

                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                    {pkg.description ||
                      (isStatic
                        ? "Dedicated static ISP IP address with state & city targeting."
                        : isFb
                          ? "Reliable residential proxy solution for Facebook Marketplace listing activities."
                          : "Premium high-speed residential proxy IP for remote work & business.")}
                  </CardDescription>

                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#181D29]">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Starting Price</p>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                        {formatPrice(pkg.priceKES ?? pkg.daily)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {isStatic ? `/ ${pkg.durationDays || 30} days` : "/ day"}
                      </span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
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
                          <span>
                            {isStatic
                              ? "Fixed Dedicated IP (Unlimited sessions)"
                              : isFb
                                ? "Clean Unused IP for Marketplace Listings"
                                : "High-Speed Non-Blacklisted Residential ASN"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                          <span>HTTP & SOCKS5 Dual Protocols</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[#245BDB] dark:text-blue-400 shrink-0" />
                          <span>Automated Instant Allocation</span>
                        </div>
                      </>
                    )}
                  </div>

                  <Link
                    href={`/buy?category=${catParam}&country=${encodeURIComponent(pkg.country)}`}
                    className="block"
                  >
                    <Button className="w-full h-11 text-xs font-bold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl shadow-md shadow-emerald-600/20">
                      <span>BUY NOW</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Product Comparison Matrix */}
      <div className="max-w-4xl mx-auto pt-10 space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-2xl font-bold font-sans text-slate-900 dark:text-white">Feature Comparison</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Compare Premium Residential vs Dedicated Static ISP Proxies
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-[#11151D] border-b border-slate-200 dark:border-[#181D29] text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4">Capability</th>
                  <th className="p-4 text-[#245BDB] dark:text-blue-400">Residential Proxies</th>
                  <th className="p-4 text-emerald-600 dark:text-emerald-400">Static ISP Proxies</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#181D29] text-slate-700 dark:text-slate-300">
                {comparisonFeatures.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50 dark:hover:bg-[#11151D]/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-900 dark:text-white">{row.name}</td>
                    <td className="p-4">{row.residential}</td>
                    <td className="p-4">{row.staticIsp}</td>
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
