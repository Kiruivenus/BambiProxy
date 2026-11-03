"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  CheckCircle2,
  Check,
  Sparkles,
} from "lucide-react"
import type { ProxyPackage } from "@/lib/proxy-packages-data"

export function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
    </svg>
  )
}

function formatUsd(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return "$0"
  if (amount >= 1000) return `$${amount.toLocaleString()}`
  if (Number.isInteger(amount)) return `$${amount}`
  return `$${amount.toFixed(2)}`
}

function formatUnitPrice(price?: number | null): string {
  if (price === undefined || price === null || isNaN(price)) return "$0.00"
  if (price < 0.1) return `$${price.toFixed(3)}`
  return `$${price.toFixed(2)}`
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
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const isResidential = category === "residential"
  const isStaticIsp = category === "static_isp"
  const isFbMarketplace = category === "fb_marketplace"

  // Rate accent colors matching screenshots:
  // Residential: Royal Blue #2A75F3
  // Static ISP: Vibrant Green #22C55E
  // FB Marketplace: Facebook Blue #1877F2
  const rateColorClass = isResidential
    ? "text-[#2A75F3]"
    : isStaticIsp
    ? "text-[#22C55E]"
    : "text-[#1877F2]"

  const checkScroll = () => {
    const el = scrollContainerRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 10)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10)
  }

  useEffect(() => {
    checkScroll()
    const el = scrollContainerRef.current
    if (el) {
      el.addEventListener("scroll", checkScroll, { passive: true })
      window.addEventListener("resize", checkScroll)
    }
    return () => {
      if (el) el.removeEventListener("scroll", checkScroll)
      window.removeEventListener("resize", checkScroll)
    }
  }, [packages])

  const scroll = (direction: "left" | "right") => {
    const el = scrollContainerRef.current
    if (!el) return
    const scrollAmount = direction === "left" ? -360 : 360
    el.scrollBy({ left: scrollAmount, behavior: "smooth" })
  }

  if (packages.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E2330] bg-[#0E1017] p-8 text-center text-slate-400 text-xs">
        Loading package inventory...
      </div>
    )
  }

  // Row feature definition for Desktop comparison table
  const featureRows = isResidential
    ? [
        { key: "total", label: "Total" },
        { key: "bonus", label: "Extra Bonus 🎁 🎁" },
        { key: "f_res_ips", label: "20M+ Residential IPs" },
        { key: "f_success", label: "High Success Rate" },
        { key: "f_pool", label: "Regularly Updated Pool" },
        { key: "f_protocols", label: "HTTP/SOCKS Protocols" },
        { key: "f_api", label: "API Access" },
      ]
    : isStaticIsp
    ? [
        { key: "total", label: "Total" },
        { key: "bonus", label: "Extra Bonus 🎁 🎁" },
        { key: "f_validity", label: "Validity Period" },
        { key: "f_share", label: "Share Code Validity" },
        { key: "f_success", label: "High Success Rate" },
        { key: "f_pool", label: "Regularly Updated Pool" },
        { key: "f_protocols", label: "HTTP/SOCKS Protocols" },
      ]
    : [
        { key: "total", label: "Total" },
        { key: "bonus", label: "Extra Bonus 🎁 🎁" },
        { key: "f_validity", label: "Validity Period" },
        { key: "f_share", label: "Plan Access" },
        { key: "f_success", label: "High Success Rate" },
        { key: "f_pool", label: "Clean Residential Pool" },
        { key: "f_protocols", label: "HTTP/SOCKS Protocols" },
      ]

  return (
    <div className="w-full">
      {/* ============================================================== */}
      {/* 1. MOBILE VIEW (md:hidden): VERTICALLY SCROLLABLE CARDS        */}
      {/* Matching exactly 9Proxy mobile screenshots (1st and 2nd images) */}
      {/* ============================================================== */}
      <div className="flex flex-col gap-4 w-full md:hidden">
        {packages.map((pkg, idx) => {
          const isSelected =
            selectedPackageId === pkg.packageId || selectedPackageId === pkg._id
          const isPopular = Boolean(pkg.isPopular)
          const isBonusTitle =
            pkg.title.includes("+") ||
            pkg.displayQuantity?.includes("+") ||
            Boolean(pkg.bonusAmount)

          const unitSuffix = pkg.unitType === "gb" ? "/GB" : "/IP"
          const hasDiscount =
            pkg.originalTotalUsd && pkg.originalTotalUsd > pkg.totalUsd
          const hasUnitPriceDiscount =
            pkg.originalUnitPriceUsd && pkg.originalUnitPriceUsd > pkg.unitPriceUsd

          // Mobile features list
          const mobileFeatures = pkg.features && pkg.features.length > 0
            ? pkg.features.slice(0, 3)
            : isResidential
            ? ["Avg. 99.5% success rates", "Avg. 0.6s response time", "HTTP/SOCKS5 protocols"]
            : isStaticIsp
            ? ["Avg. 99.5% success rates", "Avg. 0.6s response time", "HTTP/SOCKS5 protocols"]
            : ["24 Hours Access", "Clean Residential Pool", "HTTP/SOCKS5 protocols"]

          // Card container styles
          const cardBorderClass = isSelected
            ? "border-2 border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.25)]"
            : isPopular
            ? isStaticIsp
              ? "border-2 border-[#22C55E]/60 shadow-[0_0_20px_rgba(34,197,94,0.15)]"
              : "border-2 border-[#2563EB]/60 shadow-[0_0_20px_rgba(37,99,235,0.2)]"
            : "border border-[#1E2330]"

          return (
            <div
              key={pkg.packageId || idx}
              className={`w-full rounded-2xl overflow-hidden bg-[#0D0F16] ${cardBorderClass} transition-all`}
            >
              {/* Top Banner for "MOST POPULAR" */}
              {isPopular && (
                <div
                  className={`py-1.5 px-3 flex items-center justify-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
                    isStaticIsp
                      ? "bg-[#86EFAC] text-black"
                      : "bg-[#2563EB] text-white"
                  }`}
                >
                  <Sparkles className="h-3 w-3 fill-current" />
                  <span>MOST POPULAR</span>
                </div>
              )}

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                {/* Title & Quantity */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`text-sm sm:text-base font-bold ${
                      isBonusTitle ? "text-[#F59E0B]" : "text-white"
                    }`}
                  >
                    {isStaticIsp && !pkg.title.toLowerCase().startsWith("residential")
                      ? `Residential ${pkg.displayQuantity || pkg.title}`
                      : pkg.displayQuantity || pkg.title}
                  </div>
                  {isPopular && !isPopular && (
                    <span className="text-[10px] font-bold text-slate-400">
                      Popular
                    </span>
                  )}
                </div>

                {/* Price Display */}
                <div>
                  <div className="flex items-baseline">
                    <span
                      className={`text-2xl sm:text-[28px] font-black tracking-tight leading-none ${rateColorClass}`}
                    >
                      {formatUnitPrice(pkg.unitPriceUsd)}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-400 ml-1">
                      {unitSuffix}
                    </span>
                  </div>
                  {hasUnitPriceDiscount && (
                    <div className="text-[11px] text-slate-500 line-through mt-0.5">
                      {formatUnitPrice(pkg.originalUnitPriceUsd)}{unitSuffix}
                    </div>
                  )}
                </div>

                {/* Specs Box: Special Gift & Total */}
                <div className="rounded-xl bg-[#131622] border border-[#1E2335] p-3 space-y-2">
                  {/* Special Gift Row */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">
                      Special Gift 🎁
                    </span>
                    {pkg.extraBonusLabel &&
                    pkg.extraBonusLabel !== "-" &&
                    pkg.extraBonusLabel !== "--" ? (
                      <span className="text-[#F59E0B] font-bold">
                        {pkg.extraBonusLabel.toLowerCase().includes("free")
                          ? pkg.extraBonusLabel
                          : `Free ${pkg.extraBonusLabel}`}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">--</span>
                    )}
                  </div>

                  {/* Horizontal Divider */}
                  <div className="h-px bg-[#1E2335] w-full" />

                  {/* Total Row */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Total</span>
                    <div className="flex items-center gap-1.5">
                      {hasDiscount && (
                        <span className="text-slate-500 line-through text-[11px]">
                          {formatUsd(pkg.originalTotalUsd)}
                        </span>
                      )}
                      <span className="text-sm font-bold text-white">
                        {formatUsd(pkg.totalUsd)}
                      </span>
                      {pkg.discountBadge && (
                        <span className="px-1.5 py-0.5 rounded-xs bg-[#84CC16] text-black font-black text-[10px] tracking-tight">
                          {pkg.discountBadge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-2 pt-0.5">
                  {mobileFeatures.map((feat, fIdx) => (
                    <div
                      key={fIdx}
                      className="flex items-center gap-2 text-xs text-slate-300"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0 stroke-[2.2]" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Buy Now / Order Now CTA Button */}
                <div className="pt-1">
                  {ctaMode === "link" ? (
                    <Link
                      href={`/buy?category=${category}&packageId=${pkg.packageId}`}
                      className={`w-full h-11 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer active:scale-[0.99] ${
                        isPopular
                          ? isStaticIsp
                            ? "bg-[#86EFAC] hover:bg-[#6EE7B7] text-black font-extrabold shadow-md shadow-emerald-500/20"
                            : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-600/30"
                          : "bg-[#1E222D] hover:bg-[#282E3D] text-white border border-[#2B3242]"
                      }`}
                    >
                      <span>Buy Now</span>
                      <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectPackage?.(pkg)}
                      className={`w-full h-11 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer active:scale-[0.99] ${
                        isSelected
                          ? "bg-[#2563EB] text-white ring-2 ring-[#00E5FF] shadow-lg shadow-blue-500/30"
                          : isPopular
                          ? isStaticIsp
                            ? "bg-[#86EFAC] hover:bg-[#6EE7B7] text-black font-extrabold shadow-md shadow-emerald-500/20"
                            : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-600/30"
                          : "bg-[#1E222D] hover:bg-[#282E3D] text-white border border-[#2B3242]"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4 w-4 stroke-[3]" />
                          <span>Selected</span>
                        </>
                      ) : (
                        <>
                          <span>Buy Now</span>
                          <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ============================================================== */}
      {/* 2. DESKTOP VIEW (hidden md:block): TABLE COMPARISON MATRIX      */}
      {/* Matching 9Proxy desktop reference matrix                       */}
      {/* ============================================================== */}
      <div className="hidden md:block relative w-full rounded-2xl border border-[#1A1E29] bg-[#0B0D13] p-0.5 shadow-xl select-none">
        {/* Scroll Navigation Floating Chevrons */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scroll("left")}
            aria-label="Scroll left"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 h-8 w-8 rounded-full bg-[#161A26]/90 hover:bg-[#202738] border border-[#2B3347] text-white flex items-center justify-center shadow-lg transition-all cursor-pointer active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label="Scroll right"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 h-8 w-8 rounded-full bg-[#161A26]/90 hover:bg-[#202738] border border-[#2B3347] text-white flex items-center justify-center shadow-lg transition-all cursor-pointer active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Main Table Container */}
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto scrollbar-thin scrollbar-thumb-[#2563EB]/40 scrollbar-track-[#090B0F] rounded-2xl"
          style={{ scrollbarWidth: "thin" }}
        >
          <div className="min-w-fit flex flex-col divide-y divide-[#161922]">
            {/* HEADER / TOP CARDS ROW */}
            <div className="flex">
              {/* Sticky Left Corner Header */}
              <div className="w-[140px] lg:w-[170px] shrink-0 sticky left-0 z-20 bg-[#0B0D13]/98 backdrop-blur-md border-r border-[#161922] p-3 flex flex-col justify-end">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Package Tier
                </span>
              </div>

              {/* Package Header Columns */}
              {packages.map((pkg, idx) => {
                const isSelected =
                  selectedPackageId === pkg.packageId || selectedPackageId === pkg._id
                const isPopular = Boolean(pkg.isPopular)
                const packageLabel =
                  pkg.packageLabel || (isPopular ? "Most Popular" : "Regular Package")
                const isBonusTitle =
                  pkg.title.includes("+") ||
                  pkg.displayQuantity?.includes("+") ||
                  Boolean(pkg.bonusAmount)

                const columnBgClass = isSelected
                  ? "bg-[#0E1A30]"
                  : isPopular
                  ? isResidential
                    ? "bg-[#0B1528]"
                    : isStaticIsp
                    ? "bg-[#081810]"
                    : "bg-[#0A1728]"
                  : "bg-[#0D0F16]"

                return (
                  <div
                    key={pkg.packageId || idx}
                    className={`w-[155px] lg:w-[175px] shrink-0 p-3 sm:p-3.5 flex flex-col items-center justify-between text-center border-r border-[#161922] last:border-r-0 transition-colors ${columnBgClass}`}
                  >
                    {/* Top package label */}
                    <div
                      className={`text-[11px] font-semibold tracking-tight ${
                        isPopular
                          ? isResidential
                            ? "text-[#3B82F6]"
                            : isStaticIsp
                            ? "text-[#22C55E]"
                            : "text-[#38BDF8]"
                          : "text-slate-400"
                      }`}
                    >
                      {packageLabel}
                    </div>

                    {/* Quantity */}
                    <div
                      className={`mt-2 text-xs sm:text-[13px] font-bold ${
                        isBonusTitle ? "text-[#F59E0B]" : "text-white"
                      }`}
                    >
                      {pkg.displayQuantity || pkg.title}
                    </div>

                    {/* Unit Price Rate & Unit */}
                    <div className="mt-1 flex items-baseline justify-center">
                      <span
                        className={`text-xl sm:text-[22px] font-black tracking-tight leading-none ${rateColorClass}`}
                      >
                        {formatUnitPrice(pkg.unitPriceUsd)}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 ml-0.5">
                        /{pkg.unitType === "gb" ? "GB" : "IP"}
                      </span>
                    </div>

                    {/* Strikethrough rate underneath if discounted */}
                    <div className="h-4 mt-0.5 flex items-center justify-center">
                      {pkg.originalUnitPriceUsd &&
                      pkg.originalUnitPriceUsd > pkg.unitPriceUsd ? (
                        <span className="text-[10px] text-slate-500 line-through">
                          {formatUnitPrice(pkg.originalUnitPriceUsd)}/
                          {pkg.unitType === "gb" ? "GB" : "IP"}
                        </span>
                      ) : (
                        <span className="text-[10px] text-transparent select-none">
                          -
                        </span>
                      )}
                    </div>

                    {/* Order Now CTA Button */}
                    <div className="mt-3 w-full">
                      {ctaMode === "link" ? (
                        <Link
                          href={`/buy?category=${category}&packageId=${pkg.packageId}`}
                          className={`w-full h-8 py-1 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-95 ${
                            isPopular
                              ? isResidential
                               ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-blue-600/30"
                               : isStaticIsp
                               ? "bg-[#86EFAC] hover:bg-[#4ADE80] text-black font-extrabold shadow-green-500/20"
                               : "bg-[#1877F2] hover:bg-[#1464CC] text-white"
                              : "bg-[#181A22] hover:bg-[#222530] text-white border border-[#2B3040]"
                          }`}
                        >
                          <ShoppingCart className="h-3 w-3 shrink-0" />
                          <span>Order Now</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectPackage?.(pkg)}
                          className={`w-full h-8 py-1 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 ${
                            isSelected
                              ? "bg-[#2563EB] text-white ring-2 ring-[#00E5FF] shadow-lg shadow-blue-500/30"
                              : isPopular
                              ? isResidential
                                ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-blue-600/30"
                                : isStaticIsp
                                ? "bg-[#86EFAC] hover:bg-[#4ADE80] text-black font-extrabold shadow-green-500/20"
                                : "bg-[#1877F2] hover:bg-[#1464CC] text-white"
                              : "bg-[#181A22] hover:bg-[#222530] text-white border border-[#2B3040]"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3 w-3 stroke-[3]" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3 w-3 shrink-0" />
                              <span>Order Now</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* COMPARISON ATTRIBUTE ROWS */}
            {featureRows.map((row) => (
              <div key={row.key} className="flex items-center min-h-[42px]">
                {/* Sticky Left Attribute Label */}
                <div className="w-[140px] lg:w-[170px] shrink-0 sticky left-0 z-20 bg-[#0B0D13]/98 backdrop-blur-md border-r border-[#161922] px-3.5 py-2.5 flex items-center">
                  <span className="text-xs font-medium text-slate-400">
                    {row.label}
                  </span>
                </div>

                {/* Value per Package Column */}
                {packages.map((pkg, pIdx) => {
                  const isSelected =
                    selectedPackageId === pkg.packageId || selectedPackageId === pkg._id
                  const isPopular = Boolean(pkg.isPopular)

                  const columnBgClass = isSelected
                    ? "bg-[#0E1A30]"
                    : isPopular
                    ? isResidential
                      ? "bg-[#0B1528]"
                      : isStaticIsp
                      ? "bg-[#081810]"
                      : "bg-[#0A1728]"
                    : "bg-[#0D0F16]"

                  return (
                    <div
                      key={`${pkg.packageId || pIdx}-${row.key}`}
                      className={`w-[155px] lg:w-[175px] shrink-0 px-2 py-2.5 flex items-center justify-center text-center border-r border-[#161922] last:border-r-0 transition-colors ${columnBgClass}`}
                    >
                      {/* ROW: TOTAL PRICE & DISCOUNT PILL */}
                      {row.key === "total" && (
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          {pkg.originalTotalUsd &&
                            pkg.originalTotalUsd > pkg.totalUsd && (
                              <span className="text-[10px] text-slate-500 line-through">
                                {formatUsd(pkg.originalTotalUsd)}
                              </span>
                            )}
                          <span className="text-xs sm:text-[13px] font-bold text-white">
                            {formatUsd(pkg.totalUsd)}
                          </span>
                          {pkg.discountBadge && (
                            <span className="px-1.5 py-0.2 rounded-xs bg-[#84CC16] text-black font-black text-[9px] tracking-tight">
                              {pkg.discountBadge}
                            </span>
                          )}
                        </div>
                      )}

                      {/* ROW: EXTRA BONUS */}
                      {row.key === "bonus" && (
                        <div>
                          {pkg.extraBonusLabel &&
                          pkg.extraBonusLabel !== "-" &&
                          pkg.extraBonusLabel !== "--" ? (
                            isStaticIsp ? (
                              <span className="inline-block px-2 py-0.5 rounded bg-[#2563EB] text-white text-[10px] font-bold tracking-tight shadow-xs">
                                {pkg.extraBonusLabel}
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-[#F59E0B]">
                                {pkg.extraBonusLabel}
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-slate-500 font-medium">
                              --
                            </span>
                          )}
                        </div>
                      )}

                      {/* ROW: VALIDITY PERIOD */}
                      {row.key === "f_validity" && (
                        <span className="text-xs font-medium text-slate-200">
                          {pkg.validityDays ? `${pkg.validityDays} days` : "180 days"}
                        </span>
                      )}

                      {/* ROW: SHARE CODE / PLAN TIME */}
                      {row.key === "f_share" && (
                        <span className="text-xs font-medium text-slate-400">
                          Plan Time Left
                        </span>
                      )}

                      {/* ALL FEATURE CHECKMARK ROWS */}
                      {row.key.startsWith("f_") &&
                        row.key !== "f_validity" &&
                        row.key !== "f_share" && (
                          <CheckCircle2 className="h-4 w-4 text-[#22C55E] mx-auto stroke-[2.2]" />
                        )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
