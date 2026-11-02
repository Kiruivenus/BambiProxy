"use client"

import { useRef } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Sparkles, Check } from "lucide-react"
import type { ProxyPackage } from "@/lib/proxy-packages-data"

interface ProxyPackageMatrixProps {
  category: "residential" | "static_isp"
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

  return (
    <div className="space-y-4">
      {/* Category Header & Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#11141D] border border-[#1D2230] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isResidential ? "bg-[#245BDB]" : "bg-[#00E5FF]"
              } animate-pulse`}
            />
            <h2 className="text-sm sm:text-base font-black tracking-wider uppercase text-white">
              {isResidential
                ? "PREMIUM RESIDENTIAL PROXIES"
                : "STATIC RESIDENTIAL / ISP PROXIES"}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {isResidential
              ? "Browse all available residential IP packages. Clean global pools, high connection success rate, HTTP/SOCKS5 protocols, and automated instant delivery."
              : "Dedicated static ISP proxies with permanent residential ASN addresses, unmetered 1 Gbps bandwidth, and 30-day continuous session longevity."}
          </p>
        </div>

        {/* Carousel Scroll Controls */}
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
      </div>

      {/* Horizontal Carousel Container for 21 Pricing Cards */}
      <div className="relative group">
        <div
          ref={scrollContainerRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto scroll-smooth py-2 px-1 focus:outline-none scrollbar-thin scrollbar-thumb-[#245BDB]/40 scrollbar-track-[#0D1017]"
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
                className={`relative flex-none w-[205px] sm:w-[215px] h-[270px] rounded-2xl p-4 sm:p-5 flex flex-col justify-between items-center text-center transition-all select-none ${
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

                {/* 1. Package Number at top */}
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                    PACKAGE {packageNum}
                  </div>

                  {/* 2. IP Quantity directly below */}
                  <div className="text-sm font-extrabold text-white mt-1">
                    {qtyText}
                  </div>
                </div>

                {/* 3. Total package price in large, bold, electric-blue text */}
                <div className="my-auto py-1">
                  <div className="text-3xl sm:text-[32px] font-black text-[#00E5FF] tracking-tight leading-none drop-shadow-[0_0_15px_rgba(0,229,255,0.4)]">
                    ${pkg.totalUsd.toFixed(2)}
                  </div>

                  {/* 4. Price per IP displayed underneath in smaller text */}
                  <div className="text-[11px] font-semibold text-slate-300 mt-2">
                    ${pkg.unitPriceUsd.toFixed(2)} per {unitLabel}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 mt-0.5">
                    ≈ KES {totalKes.toLocaleString()}
                  </div>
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
