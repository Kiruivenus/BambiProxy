"use client"

import { Check, ShoppingCart, Sparkles } from "lucide-react"
import type { ProxyPackage } from "@/lib/proxy-packages-data"

interface ProxyPackageMatrixProps {
  category: "residential" | "static_isp"
  packages: ProxyPackage[]
  selectedPackageId: string | null
  onSelectPackage: (pkg: ProxyPackage) => void
  kesToUsdRate?: number
}

export function ProxyPackageMatrix({
  category,
  packages,
  selectedPackageId,
  onSelectPackage,
  kesToUsdRate = 130,
}: ProxyPackageMatrixProps) {
  const isResidential = category === "residential"
  const activeColor = isResidential ? "#3B82F6" : "#22C55E"
  const activeBorderColor = isResidential ? "border-[#2563EB]" : "border-[#22C55E]"
  const activeRingColor = isResidential ? "ring-2 ring-[#3B82F6]" : "ring-2 ring-[#22C55E]"

  if (packages.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-8 text-center text-slate-500 dark:text-zinc-400">
        Loading package inventory...
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#1E2330] bg-white dark:bg-[#0B0D12] p-3 sm:p-5 space-y-4 shadow-sm overflow-hidden">
      {/* Category Banner Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-[#181D29] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isResidential ? "bg-blue-500" : "bg-emerald-500"
              } animate-pulse`}
            />
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {isResidential
                ? "Premium Residential Proxies (IP Pool Packages)"
                : "Static Residential / ISP Proxies (Bandwidth GB Packages)"}
            </h3>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
            {isResidential
              ? "Select an IP pool tier below. High success rate, regularly updated residential IP allocations."
              : "Select a high-speed ISP datacenter bandwidth quota below. Dedicated 1 Gbps unmetered speed."}
          </p>
        </div>
        <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 self-end sm:self-auto">
          Exchange Rate: 1 USD ≈ {kesToUsdRate} KES
        </div>
      </div>

      {/* Responsive Horizontal Scroll Container for the Matrix Table */}
      <div className="w-full overflow-x-auto pb-2 -mx-1 px-1">
        <table className="w-full border-collapse text-left min-w-[760px] lg:min-w-[940px]">
          {/* Header Row: Package Cards */}
          <thead>
            <tr>
              <th className="w-[150px] p-2 align-bottom font-bold text-xs uppercase tracking-wider text-slate-400 dark:text-zinc-500 pb-4">
                Tier Plan
              </th>
              {packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.packageId || selectedPackageId === pkg._id
                const isPopular = pkg.isPopular

                return (
                  <th
                    key={pkg.packageId}
                    className="p-1.5 sm:p-2 align-top text-center w-[130px] lg:w-[150px]"
                  >
                    <div
                      className={`relative flex flex-col justify-between h-[180px] p-3 rounded-xl border transition-all ${
                        isSelected
                          ? `${activeRingColor} ${activeBorderColor} bg-slate-50 dark:bg-[#121620] shadow-md`
                          : isPopular
                          ? isResidential
                            ? "border-[#2563EB]/70 bg-blue-50/20 dark:bg-blue-950/20"
                            : "border-emerald-500/70 bg-emerald-50/20 dark:bg-emerald-950/20"
                          : "border-slate-200 dark:border-[#1E2330] bg-slate-50/60 dark:bg-[#11141C] hover:border-slate-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      {/* Top Label */}
                      <div className="text-[10px] font-bold uppercase tracking-wider">
                        {isPopular ? (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isResidential
                                ? "text-[#3B82F6]"
                                : "text-[#22C55E]"
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            Most Popular
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-zinc-400">
                            {pkg.packageLabel || "Regular Package"}
                          </span>
                        )}
                      </div>

                      {/* Title: 100 IPs or 5 GB */}
                      <div className="my-1">
                        <div className="text-base sm:text-lg lg:text-xl font-black text-slate-900 dark:text-white leading-tight">
                          {pkg.title}
                        </div>
                        {/* Price per unit */}
                        <div className="text-xs sm:text-sm font-bold mt-1">
                          <span
                            className={
                              isPopular
                                ? isResidential
                                  ? "text-[#3B82F6]"
                                  : "text-[#22C55E]"
                                : "text-slate-800 dark:text-zinc-200"
                            }
                          >
                            ${pkg.unitPriceUsd?.toFixed(3).replace(/\.?0+$/, "") || pkg.unitPriceUsd}/
                            {pkg.unitType === "gb" ? "GB" : "IP"}
                          </span>
                        </div>
                        {/* Original crossed-out unit price if available */}
                        {pkg.originalUnitPriceUsd &&
                          pkg.originalUnitPriceUsd > pkg.unitPriceUsd && (
                            <div className="text-[10px] text-slate-400 line-through">
                              ${pkg.originalUnitPriceUsd?.toFixed(2)}/
                              {pkg.unitType === "gb" ? "GB" : "IP"}
                            </div>
                          )}
                      </div>

                      {/* Action Button: Order Now */}
                      <button
                        type="button"
                        onClick={() => onSelectPackage(pkg)}
                        className={`w-full py-1.5 sm:py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs ${
                          isSelected
                            ? isResidential
                              ? "bg-[#2563EB] text-white ring-2 ring-blue-400 shadow-blue-500/20"
                              : "bg-[#22C55E] text-black ring-2 ring-emerald-400 shadow-emerald-500/20"
                            : isPopular
                            ? isResidential
                              ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                              : "bg-[#22C55E] hover:bg-[#16A34A] text-black"
                            : "bg-slate-200 hover:bg-slate-300 dark:bg-[#1E2330] dark:hover:bg-[#282F40] text-slate-800 dark:text-zinc-200"
                        }`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>{isSelected ? "Selected" : "Order Now"}</span>
                      </button>
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>

          {/* Matrix Rows: Total, Bonus, Features Checklist */}
          <tbody className="divide-y divide-slate-100 dark:divide-[#181D29] text-xs">
            {/* Row 1: Total Price */}
            <tr>
              <td className="p-2.5 sm:p-3 font-bold text-slate-700 dark:text-zinc-300">
                Total
              </td>
              {packages.map((pkg) => (
                <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {pkg.originalTotalUsd && pkg.originalTotalUsd > pkg.totalUsd && (
                      <span className="line-through text-slate-400 text-[11px]">
                        ${pkg.originalTotalUsd.toLocaleString()}
                      </span>
                    )}
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      ${pkg.totalUsd.toLocaleString()}
                    </span>
                    {pkg.discountBadge && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-[#84CC16]/20 text-[#65A30D] dark:text-[#84CC16] border border-[#84CC16]/30">
                        {pkg.discountBadge}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">
                    ≈ KES {(pkg.totalKes || Math.round(pkg.totalUsd * kesToUsdRate)).toLocaleString()}
                  </div>
                </td>
              ))}
            </tr>

            {/* Row 2: Extra Bonus */}
            <tr>
              <td className="p-2.5 sm:p-3 font-bold text-slate-700 dark:text-zinc-300">
                Extra Bonus 🎁🎁
              </td>
              {packages.map((pkg) => (
                <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center font-bold">
                  {pkg.extraBonusLabel && pkg.extraBonusLabel !== "--" ? (
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-600 text-white font-black text-[11px] shadow-xs">
                      {pkg.extraBonusLabel}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-zinc-600 font-normal">--</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Specific Rows for Static ISP (Screenshot 2) */}
            {!isResidential && (
              <>
                <tr>
                  <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                    Validity Period
                  </td>
                  {packages.map((pkg) => (
                    <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center font-semibold text-slate-800 dark:text-zinc-200">
                      {pkg.validityDays || 180} days
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                    Share Code Validity
                  </td>
                  {packages.map((pkg) => (
                    <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center font-semibold text-slate-800 dark:text-zinc-200">
                      Plan Time Left
                    </td>
                  ))}
                </tr>
              </>
            )}

            {/* Specific Row for Residential IPs (Screenshot 3) */}
            {isResidential && (
              <tr>
                <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                  20M+ Residential IPs
                </td>
                {packages.map((pkg) => (
                  <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                    <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                  </td>
                ))}
              </tr>
            )}

            {/* Common Feature: High Success Rate */}
            <tr>
              <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                High Success Rate
              </td>
              {packages.map((pkg) => (
                <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                  <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                </td>
              ))}
            </tr>

            {/* Common Feature: Regularly Updated Pool */}
            <tr>
              <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                Regularly Updated Pool
              </td>
              {packages.map((pkg) => (
                <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                  <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                </td>
              ))}
            </tr>

            {/* Common Feature: HTTP/SOCKS Protocols */}
            <tr>
              <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                HTTP/SOCKS Protocols
              </td>
              {packages.map((pkg) => (
                <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                  <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                </td>
              ))}
            </tr>

            {/* Residential Only Feature: API Access */}
            {isResidential && (
              <tr>
                <td className="p-2.5 sm:p-3 font-medium text-slate-600 dark:text-zinc-400">
                  API Access
                </td>
                {packages.map((pkg) => (
                  <td key={pkg.packageId} className="p-2.5 sm:p-3 text-center">
                    <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
