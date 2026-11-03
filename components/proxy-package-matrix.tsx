"use client"

import { useRef } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Sparkles, Check } from "lucide-react"
import type { ProxyPackage } from "@/lib/proxy-packages-data"

export function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
    </svg>
  )
}

interface ProxyPackageMatrixProps {
  category: "residential" | "static_isp" | "fb_marketplace"
  packages: ProxyPackage[]
  selectedPackageId?: string | null
  onSelectPackage?: (pkg: ProxyPackage) => void
  kesToUsdRate?: number
  ctaMode?: "select" | "link"
}

export function ProxyPackageMatrix({
  category,
  packages,
  selectedPackageId,
  onSelectPackage,
  kesToUsdRate = 130,
  ctaMode = "select",
}: ProxyPackageMatrixProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const isResidential = category === "residential"
  const isFbMarketplace = category === "fb_marketplace"
  const isStaticIsp = category === "static_isp"

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === "left" ? -460 : 460
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" })
    }
  }

  if (packages.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E2330] bg-[#12141C] p-8 text-center text-slate-400">
        Loading package inventory...
      </div>
    )
  }

  // Titles and descriptions per category
  const headerTitle = isFbMarketplace
    ? "PREMIUM RESIDENTIAL PROXIES FOR FACEBOOK MARKETPLACE"
    : isResidential
    ? "PREMIUM RESIDENTIAL PROXIES"
    : "STATIC RESIDENTIAL / ISP PROXIES"

  const headerDescription = isFbMarketplace
    ? "Three specialized plans tailored specifically for Facebook Marketplace listing activities, multi-account management, anti-ban durability, and maximum longevity."
    : isResidential
    ? "Browse all 21 official residential IP packages. Clean global pools, high connection success rate, HTTP/SOCKS5 protocols, and automated instant delivery."
    : "Dedicated static ISP proxies with permanent residential ASN addresses, unmetered 1 Gbps bandwidth, and 30-day continuous session longevity."

  const dotColorClass = isFbMarketplace
    ? "bg-[#1877F2]"
    : isResidential
    ? "bg-[#245BDB]"
    : "bg-[#00E5FF]"

  return (
    <div className="space-y-4">
      {/* Category Header & Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#11141D] border border-[#1D2230] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            {isFbMarketplace ? (
              <div className="h-5 w-5 rounded-md bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#1877F2]/40">
                <FacebookIcon className="h-3.5 w-3.5" />
              </div>
            ) : (
              <span className={`h-2.5 w-2.5 rounded-full ${dotColorClass} animate-pulse`} />
            )}
            <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white">
              {headerTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {headerDescription}
          </p>
        </div>

        {/* Carousel Scroll Controls (shown when > 3 packages or wide view) */}
        {packages.length > 3 && (
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <span className="text-[11px] font-semibold text-slate-400 mr-1 hidden sm:inline">
              Scroll {packages.length} Packages:
            </span>
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="h-8 w-8 rounded-xl bg-[#171B26] border border-[#23293A] text-slate-300 hover:text-white hover:border-[#245BDB] hover:bg-[#1E2436] flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="h-8 w-8 rounded-xl bg-[#171B26] border border-[#23293A] text-slate-300 hover:text-white hover:border-[#245BDB] hover:bg-[#1E2436] flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Pricing Cards Container */}
      <div className="relative group">
        <div
          ref={scrollContainerRef}
          className={`py-2 px-1 focus:outline-none scrollbar-thin scrollbar-thumb-[#245BDB]/40 scrollbar-track-[#0D1017] ${
            isFbMarketplace && packages.length <= 3
              ? "flex flex-wrap sm:flex-nowrap justify-center gap-4 sm:gap-5"
              : "flex gap-3.5 sm:gap-4 overflow-x-auto scroll-smooth"
          }`}
          style={{ scrollbarWidth: "thin" }}
        >
          {packages.map((pkg, idx) => {
            const isSelected =
              selectedPackageId === pkg.packageId || selectedPackageId === pkg._id
            const isPopular = Boolean(pkg.isPopular)
            const packageNum = pkg.packageNumber || idx + 1
            const qtyText = pkg.displayQuantity || `<${pkg.amount} ${pkg.unitType === "gb" ? "GB" : "IPs"}>`
            const totalKes = pkg.totalKes || Math.round(pkg.totalUsd * kesToUsdRate)
            const unitLabel = pkg.unitType === "gb" ? "GB" : "IP"

            return (
              <div
                key={pkg.packageId || idx}
                className={`relative flex-none rounded-2xl p-4 sm:p-5 flex flex-col justify-between items-center text-center transition-all select-none ${
                  isFbMarketplace
                    ? "w-full sm:w-[245px] md:w-[260px] min-h-[310px]"
                    : "w-[205px] sm:w-[215px] min-h-[275px]"
                } ${
                  isSelected
                    ? "bg-[#141A28] border-2 border-[#00E5FF] ring-4 ring-[#00E5FF]/20 shadow-[0_0_25px_rgba(0,229,255,0.25)] -translate-y-0.5"
                    : isPopular
                    ? "bg-[#12151F] border-2 border-[#245BDB] shadow-[0_0_20px_rgba(36,91,219,0.2)] hover:border-[#3B82F6]"
                    : "bg-[#11141C] border border-[#1E2433] hover:border-[#245BDB]/60 hover:bg-[#141822]"
                }`}
              >
                {/* Popular Pill Badge */}
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#245BDB] text-white text-[9px] font-black uppercase tracking-wider shadow-md shadow-blue-500/30 flex items-center gap-1">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>POPULAR</span>
                  </div>
                )}

                {/* 1. Package Number / Plan Title at top */}
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                    {isFbMarketplace ? pkg.title : `PACKAGE ${packageNum}`}
                  </div>

                  {/* Optional plan sub-label (e.g. DAILY, WEEKLY, MONTHLY) */}
                  {isFbMarketplace && pkg.packageLabel && (
                    <div className="text-xs font-black text-[#00E5FF] uppercase tracking-wider mt-0.5">
                      {pkg.packageLabel}
                    </div>
                  )}

                  {/* 2. Access / Quantity directly below */}
                  <div className="text-sm font-extrabold text-white mt-1">
                    {qtyText}
                  </div>
                </div>

                {/* 3. Total package price in large, bold, electric-blue text */}
                <div className="my-auto py-2 w-full">
                  <div className="text-3xl sm:text-[34px] font-black text-[#00E5FF] tracking-tight leading-none drop-shadow-[0_0_15px_rgba(0,229,255,0.4)]">
                    ${pkg.totalUsd.toFixed(2)}
                  </div>

                  {/* 4. Price per IP displayed underneath in smaller text */}
                  <div className="text-[11px] font-semibold text-slate-300 mt-2">
                    {pkg.unitPriceLabel || `$${pkg.unitPriceUsd.toFixed(2)} per ${unitLabel}`}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 mt-0.5">
                    ≈ KES {totalKes.toLocaleString()}
                  </div>

                  {/* Highlighted Special Offer and Discount Badge */}
                  {pkg.specialOffer && (
                    <div className="mt-2.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase tracking-wider shadow-[0_0_10px_rgba(245,158,11,0.2)] flex items-center justify-center gap-1 mx-auto max-w-full">
                      <Sparkles className="h-2.5 w-2.5 text-amber-400 shrink-0" />
                      <span className="truncate">{pkg.specialOffer}</span>
                    </div>
                  )}
                </div>

                {/* 5. ORDER NOW button at bottom */}
                {ctaMode === "link" ? (
                  <Link
                    href={`/buy?category=${category}&packageId=${pkg.packageId}`}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95 ${
                      isPopular
                        ? "bg-[#245BDB] hover:bg-[#1E4DC2] text-white shadow-md shadow-blue-600/30"
                        : "bg-[#181D2A] hover:bg-[#245BDB] text-white border border-[#262E42] hover:border-[#245BDB]"
                    }`}
                  >
                    <span>ORDER NOW</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectPackage?.(pkg)}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95 ${
                      isSelected
                        ? "bg-[#00E5FF] text-black ring-2 ring-[#00E5FF] font-black shadow-[0_0_15px_rgba(0,229,255,0.4)]"
                        : isPopular
                        ? "bg-[#245BDB] hover:bg-[#1E4DC2] text-white shadow-md shadow-blue-600/30"
                        : "bg-[#181D2A] hover:bg-[#245BDB] text-white border border-[#262E42] hover:border-[#245BDB]"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        <span>SELECTED</span>
                      </>
                    ) : (
                      <span>ORDER NOW</span>
                    )}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
