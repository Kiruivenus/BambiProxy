"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { ProxyCard, type DashboardProxyItem } from "@/components/proxy-card"
import { CustomerTickets, type InitialProxyClaim } from "@/components/customer-tickets"
import type { ProxyCategory } from "@/lib/types"
import { InfusionSpinner, PageLoader } from "@/components/ui/infusion-spinner"
import {
  Loader2,
  Clock,
  Mail,
  Copy,
  Eye,
  EyeOff,
  Download,
  FileSpreadsheet,
  Check,
  Ticket,
  KeyRound,
  RefreshCw,
  Layers,
  CheckCircle2,
  ShoppingCart,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"

const ALL_DEFAULT_PACKAGES: ProxyPackage[] = [
  ...DEFAULT_FB_MARKETPLACE_PACKAGES,
  ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
  ...DEFAULT_STATIC_ISP_GB_PACKAGES,
]

interface PurchasedEmail {
  id: string
  emailAddress: string
  password: string
  domain: string
  server?: string
  purchasedAt: string
}

interface LivePricingRecord {
  id?: string
  country: string
  countryCode: string
  category?: ProxyCategory | string
  daily: number
  durationDays?: number
}

// Category Icons for the Horizontal Category Selector & Product Info Header
function CategoryIcon({
  category,
  size = "sm",
}: {
  category: ProxyCategory
  size?: "sm" | "lg"
}) {
  const containerSize = size === "lg" ? "h-12 w-12 sm:h-14 sm:w-14 rounded-2xl" : "h-9 w-9 sm:h-10 sm:w-10 rounded-xl"
  const iconSize = size === "lg" ? "h-6 w-6 sm:h-7 sm:w-7" : "h-4.5 w-4.5 sm:h-5 sm:w-5"

  if (category === "fb_marketplace") {
    return (
      <div
        className={`${containerSize} bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#1877F2]/30 select-none`}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconSize} aria-hidden="true">
          <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
        </svg>
      </div>
    )
  }

  if (category === "residential") {
    return (
      <div
        className={`${containerSize} bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/25 select-none`}
      >
        <svg viewBox="0 0 24 24" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 16.5C9.5 15.5 10.7 15 12 15C13.3 15 14.5 15.5 15.5 16.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="18.5" r="0.9" fill="currentColor" />
        </svg>
      </div>
    )
  }

  // Static Residential / ISP
  return (
    <div
      className={`${containerSize} bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/25 select-none`}
    >
      <svg viewBox="0 0 24 24" fill="none" className={iconSize} aria-hidden="true">
        <rect x="3" y="4" width="18" height="6" rx="2" stroke="currentColor" strokeWidth="2" />
        <rect x="3" y="14" width="18" height="6" rx="2" stroke="currentColor" strokeWidth="2" />
        <circle cx="7" cy="7" r="1.25" fill="currentColor" />
        <circle cx="7" cy="17" r="1.25" fill="currentColor" />
        <path d="M14 7H17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 17H17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export function DashboardTabs() {
  const [activeProxies, setActiveProxies] = useState<DashboardProxyItem[]>([])
  const [expiredProxies, setExpiredProxies] = useState<DashboardProxyItem[]>([])
  const [purchasedEmails, setPurchasedEmails] = useState<PurchasedEmail[]>([])
  const [pricings, setPricings] = useState<LivePricingRecord[]>([])
  const [packages, setPackages] = useState<ProxyPackage[]>(ALL_DEFAULT_PACKAGES)
  const [, setBalance] = useState<number>(0)
  const [maxReplacements, setMaxReplacements] = useState<number>(3)
  const [replacementCooldownHours, setReplacementCooldownHours] = useState<number>(3)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())
  const [copiedItem, setCopiedItem] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  // Selected Category: "fb_marketplace" | "residential" | "static_isp"
  const [selectedCategory, setSelectedCategory] = useState<ProxyCategory>("fb_marketplace")
  // Category Action View: "active" (Active Proxies) | "history" (Purchase History)
  const [categoryAction, setCategoryAction] = useState<"active" | "history">("active")
  // Secondary workspace view for extra services: "proxies" | "all" | "tickets" | "emails"
  const [secondaryView, setSecondaryView] = useState<"proxies" | "all" | "tickets" | "emails">("proxies")
  const [initialClaim, setInitialClaim] = useState<InitialProxyClaim | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const sectionParam = params.get("section")
      const tabParam = params.get("tab")

      if (sectionParam === "fb_marketplace" || sectionParam === "residential" || sectionParam === "static_isp") {
        setSelectedCategory(sectionParam)
        setSecondaryView("proxies")
        setCategoryAction("active")
      } else if (tabParam === "static_isp" || tabParam === "residential" || tabParam === "fb_marketplace") {
        setSelectedCategory(tabParam)
        setSecondaryView("proxies")
        setCategoryAction("active")
      } else if (tabParam === "expired") {
        setSecondaryView("proxies")
        setCategoryAction("history")
      } else if (tabParam === "active") {
        setSecondaryView("all")
      } else if (tabParam === "tickets" || tabParam === "emails") {
        setSecondaryView(tabParam)
      }
    }
  }, [])

  const fetchData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true)
    try {
      if (isManualRefresh) {
        // Full load on initial mount or manual user refresh
        const [activeRes, expiredRes, emailsRes, balanceRes, pricingRes, packagesRes] = await Promise.all([
          fetch("/api/user/proxies?type=active"),
          fetch("/api/user/proxies?type=expired"),
          fetch("/api/user/emails"),
          fetch("/api/user/balance"),
          fetch("/api/pricing"),
          fetch("/api/proxy-packages"),
        ])

        const [activeData, expiredData, emailsData, balanceData, pricingData, packagesData] = await Promise.all([
          activeRes.json(),
          expiredRes.json(),
          emailsRes.json(),
          balanceRes.json(),
          pricingRes.ok ? pricingRes.json() : Promise.resolve({ pricing: [] }),
          packagesRes.ok ? packagesRes.json() : Promise.resolve({ packages: [] }),
        ])

        const fetchedActive: DashboardProxyItem[] = activeData.proxies || []
        setActiveProxies(fetchedActive)
        setExpiredProxies(expiredData.proxies || [])
        setPurchasedEmails(emailsData.emails || [])
        setPricings(pricingData.pricing || [])
        if (packagesData.packages && Array.isArray(packagesData.packages) && packagesData.packages.length > 0) {
          setPackages(packagesData.packages)
        }
        if (activeData.maxReplacements !== undefined) {
          setMaxReplacements(activeData.maxReplacements)
        }
        if (activeData.replacementCooldownHours !== undefined) {
          setReplacementCooldownHours(activeData.replacementCooldownHours)
        }
        if (balanceData.balance !== undefined) {
          setBalance(balanceData.balance)
        }

        setLoading((wasLoading) => {
          if (wasLoading && fetchedActive.length > 0 && typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search)
            if (!params.get("section") && !params.get("tab")) {
              const hasFb = fetchedActive.some((p) => p.category === "fb_marketplace")
              const hasRes = fetchedActive.some((p) => !p.category || p.category === "residential")
              const hasStatic = fetchedActive.some((p) => p.category === "static_isp")
              if (hasFb) setSelectedCategory("fb_marketplace")
              else if (hasRes) setSelectedCategory("residential")
              else if (hasStatic) setSelectedCategory("static_isp")
            }
          }
          return false
        })
      } else {
        // Lightweight background sync: only check active proxies and balance
        const [activeRes, balanceRes] = await Promise.all([
          fetch("/api/user/proxies?type=active"),
          fetch("/api/user/balance"),
        ])
        const [activeData, balanceData] = await Promise.all([
          activeRes.json(),
          balanceRes.json(),
        ])
        if (activeData.proxies) setActiveProxies(activeData.proxies)
        if (balanceData.balance !== undefined) setBalance(balanceData.balance)
        if (activeData.maxReplacements !== undefined) setMaxReplacements(activeData.maxReplacements)
        if (activeData.replacementCooldownHours !== undefined) setReplacementCooldownHours(activeData.replacementCooldownHours)
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
      setLoading(false)
    } finally {
      if (isManualRefresh) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData(true)
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return
      fetchData(false)
    }, 60000)
    const handleFocus = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchData(false)
      }
    }
    window.addEventListener("focus", handleFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [fetchData])

  const handleSelectCategory = (category: ProxyCategory) => {
    setSelectedCategory(category)
    setSecondaryView("proxies")
  }

  const handleSelectAction = (action: "active" | "history") => {
    setCategoryAction(action)
    setSecondaryView("proxies")
  }

  const handleClaimProxy = useCallback(
    (proxy: DashboardProxyItem, mode: "refund" | "replacement") => {
      const proxyLabel = `#${proxy.uniqueCode || proxy.id.slice(-4)} (${proxy.ip}:${proxy.port} — ${proxy.country})`
      setInitialClaim({
        purchaseId: proxy.id,
        proxyLabel,
        mode,
      })
      setSecondaryView("tickets")
    },
    []
  )

  const handleClearInitialClaim = useCallback(() => {
    setInitialClaim(null)
  }, [])

  // Independent Data: Category Active Pools
  const fbActiveProxies = activeProxies.filter((p) => p.category === "fb_marketplace")
  const resActiveProxies = activeProxies.filter((p) => !p.category || p.category === "residential")
  const ispActiveProxies = activeProxies.filter((p) => p.category === "static_isp")

  // Independent Data: Category History Pools (expired or refunded purchases)
  const fbHistoryProxies = expiredProxies.filter((p) => p.category === "fb_marketplace")
  const resHistoryProxies = expiredProxies.filter((p) => !p.category || p.category === "residential")
  const ispHistoryProxies = expiredProxies.filter((p) => p.category === "static_isp")

  // Current Active & History Proxies for the Selected Category
  const currentActiveProxies =
    selectedCategory === "fb_marketplace"
      ? fbActiveProxies
      : selectedCategory === "residential"
        ? resActiveProxies
        : ispActiveProxies

  const currentHistoryProxies =
    selectedCategory === "fb_marketplace"
      ? fbHistoryProxies
      : selectedCategory === "residential"
        ? resHistoryProxies
        : ispHistoryProxies

  // Live dynamic cheapest price among the listed plans for each proxy category
  const getCategoryMinPrice = (cat: ProxyCategory): number | null => {
    const activePackages = (packages.length > 0 ? packages : ALL_DEFAULT_PACKAGES).filter(
      (p) => p.category === cat && p.isEnabled !== false
    )

    const validPlanPrices = activePackages
      .map((p) => {
        if (p.totalKes && p.totalKes > 0) return p.totalKes
        if (p.totalUsd && p.totalUsd > 0) return Math.round(p.totalUsd * 130)
        return null
      })
      .filter((n): n is number => n !== null && Number.isFinite(n) && n > 0)

    if (validPlanPrices.length > 0) {
      return Math.min(...validPlanPrices)
    }

    // Secondary fallback to MongoDB pricing if daily rate exists
    const matches = pricings.filter((p) => {
      if (cat === "static_isp") return p.category === "static_isp"
      if (cat === "fb_marketplace") return p.category === "fb_marketplace"
      return p.category === "residential"
    })
    const validPrices = matches.map((m) => Number(m.daily)).filter((n) => Number.isFinite(n) && n > 0)
    if (validPrices.length > 0) return Math.min(...validPrices)

    return null
  }

  const fbMinPrice = getCategoryMinPrice("fb_marketplace")
  const resMinPrice = getCategoryMinPrice("residential")
  const ispMinPrice = getCategoryMinPrice("static_isp")

  const currentMinPrice =
    selectedCategory === "fb_marketplace"
      ? fbMinPrice
      : selectedCategory === "residential"
        ? resMinPrice
        : ispMinPrice

  const formatCardFromPrice = (minPrice: number | null, unitSuffix = "") => {
    if (minPrice === null) return "Check Live Pricing"
    return `From KES ${minPrice.toLocaleString()}${unitSuffix}`
  }

  const formatDetailStartsPrice = (minPrice: number | null, unitSuffix = "") => {
    if (minPrice === null) return "Check Live Pricing"
    return `KES ${minPrice.toLocaleString()}${unitSuffix}`
  }

  const categoryName =
    selectedCategory === "fb_marketplace"
      ? "Facebook Marketplace"
      : selectedCategory === "residential"
        ? "Premium Residential"
        : "Static Residential / ISP"

  // Export handlers
  const formatProxyLine = (p: DashboardProxyItem) =>
    p.username && p.password ? `${p.ip}:${p.port}:${p.username}:${p.password}` : `${p.ip}:${p.port}`

  const handleDownloadTxt = (list: DashboardProxyItem[], filenamePrefix: string) => {
    const content = list.map(formatProxyLine).join("\n")
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `bambiproxy-${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadCsv = (list: DashboardProxyItem[], filenamePrefix: string) => {
    const header = "ID,Category,Country,IP,Port,Username,Password,Protocol,PurchasedAtUTC,ExpiresAtUTC,Note"
    const rows = list.map((p) =>
      [
        p.uniqueCode || "",
        p.category || "residential",
        `"${p.country}"`,
        p.ip,
        p.port,
        p.username || "",
        p.password || "",
        p.protocol || "socks5",
        p.purchasedAt,
        p.expiresAt,
        `"${(p.note || "").replace(/"/g, '""')}"`,
      ].join(",")
    )
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `bambiproxy-${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyAll = async (list: DashboardProxyItem[]) => {
    await navigator.clipboard.writeText(list.map(formatProxyLine).join("\n"))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  const renderExportToolbar = (list: DashboardProxyItem[], slug: string) => {
    if (list.length === 0) return null
    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#262934]">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Showing <strong>{list.length}</strong> endpoint(s)
        </span>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopyAll(list)}
            className="h-8 text-xs font-bold bg-white dark:bg-black border-slate-200 dark:border-[#262934] hover:bg-slate-100 dark:hover:bg-zinc-900"
          >
            {copiedAll ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
            {copiedAll ? "Copied All" : "Copy All"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadTxt(list, slug)}
            className="h-8 text-xs font-bold bg-white dark:bg-black border-slate-200 dark:border-[#262934] hover:bg-slate-100 dark:hover:bg-zinc-900"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-[#3B82F6]" />
            Export .TXT
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadCsv(list, slug)}
            className="h-8 text-xs font-bold bg-white dark:bg-black border-slate-200 dark:border-[#262934] hover:bg-slate-100 dark:hover:bg-zinc-900"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5 text-emerald-500 dark:text-emerald-400" />
            Export .CSV
          </Button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl">
        <PageLoader message="Loading your proxies..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  return (
    <div className="space-y-2.5 sm:space-y-3">
      {/* 1. PROXY CATEGORY SELECTOR (Display all three categories in one horizontal row) */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <div className="grid grid-cols-3 gap-2 sm:gap-3.5 min-w-[360px] sm:min-w-0 w-full">
          {/* Category 1: Facebook Marketplace Proxies */}
          <button
            type="button"
            onClick={() => handleSelectCategory("fb_marketplace")}
            aria-pressed={selectedCategory === "fb_marketplace"}
            className={`group text-left p-3 sm:p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
              selectedCategory === "fb_marketplace"
                ? "bg-white dark:bg-black border-[#2E90FA] ring-1 ring-[#2E90FA]/40 shadow-sm"
                : "bg-white/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-[#2E323D] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <CategoryIcon category="fb_marketplace" size="sm" />
              {fbActiveProxies.length > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#2E90FA]/15 text-[#2E90FA] shrink-0">
                  {fbActiveProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-xs sm:text-sm md:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1 sm:line-clamp-none">
                Facebook Marketplace Proxies
              </h2>
              <p className="text-xs sm:text-[13px] font-semibold text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
                {formatCardFromPrice(fbMinPrice)}
              </p>
            </div>
          </button>

          {/* Category 2: Premium Residential Proxies */}
          <button
            type="button"
            onClick={() => handleSelectCategory("residential")}
            aria-pressed={selectedCategory === "residential"}
            className={`group text-left p-3 sm:p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
              selectedCategory === "residential"
                ? "bg-white dark:bg-black border-[#16A34A] ring-1 ring-[#16A34A]/40 shadow-sm"
                : "bg-white/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-[#2E323D] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <CategoryIcon category="residential" size="sm" />
              {resActiveProxies.length > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] shrink-0">
                  {resActiveProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-xs sm:text-sm md:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1 sm:line-clamp-none">
                Premium Residential Proxies
              </h2>
              <p className="text-xs sm:text-[13px] font-semibold text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
                {formatCardFromPrice(resMinPrice)}
              </p>
            </div>
          </button>

          {/* Category 3: Static Residential / ISP Proxies */}
          <button
            type="button"
            onClick={() => handleSelectCategory("static_isp")}
            aria-pressed={selectedCategory === "static_isp"}
            className={`group text-left p-3 sm:p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
              selectedCategory === "static_isp"
                ? "bg-white dark:bg-black border-[#D97706] ring-1 ring-[#D97706]/40 shadow-sm"
                : "bg-white/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-[#2E323D] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <CategoryIcon category="static_isp" size="sm" />
              {ispActiveProxies.length > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] shrink-0">
                  {ispActiveProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-xs sm:text-sm md:text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1 sm:line-clamp-none">
                Static Residential / ISP Proxies
              </h2>
              <p className="text-xs sm:text-[13px] font-semibold text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
                {formatCardFromPrice(ispMinPrice)}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 2. PRODUCT INFORMATION SECTION & 3 ACTION BUTTONS (NO BAMBI PROXY WORDS, ENLARGED FONTS) */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 transition-all">
        <div className="flex flex-col gap-4">
          {/* Top Info: Icon on left, Title & Description directly on right */}
          <div className="flex items-start gap-3 sm:gap-4">
            <CategoryIcon category={selectedCategory} size="lg" />

            <div className="space-y-1.5 min-w-0 flex-1">
              {selectedCategory === "fb_marketplace" && (
                <>
                  <h3 className="text-sm sm:text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                    PREMIUM RESIDENTIAL PROXIES FOR FACEBOOK MARKETPLACE
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    Reliable Residential Proxy Solutions for Facebook Marketplace Listing Activities.
                  </p>
                </>
              )}

              {selectedCategory === "residential" && (
                <>
                  <h3 className="text-sm sm:text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                    PREMIUM RESIDENTIAL PROXIES
                  </h3>
                  <p className="text-xs sm:text-sm font-bold tracking-wide text-slate-800 dark:text-slate-200 uppercase">
                    IDEAL FOR REMOTE WORK &amp; ONLINE BUSINESS ACTIVITIES
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold tracking-wider text-emerald-600 dark:text-[#4ADE80]">
                    HIGH-SPEED • STABLE • UNUSED • NON-BLACKLISTED
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    Get access to premium-quality residential proxies designed to deliver speed, stability, and reliable connectivity.
                  </p>
                </>
              )}

              {selectedCategory === "static_isp" && (
                <>
                  <h3 className="text-sm sm:text-base md:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                    STATIC RESIDENTIAL / ISP PROXIES
                  </h3>
                  <p className="text-xs sm:text-sm font-bold tracking-wide text-amber-600 dark:text-[#FBBF24] uppercase">
                    PREMIUM ISP PROXIES WITH UNLIMITED SESSIONS &amp; STATE/CITY TARGETING
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    Get fast, private, and reliable connections with a dedicated IP address that&apos;s yours alone. Enjoy premium ISP providers, unlimited sessions, precise state and city targeting, and reliable performance for secure automation and web scraping.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Dotted Divider + Starting Price + 3 Horizontally Arranged Action Buttons */}
          <div className="pt-3.5 border-t border-dashed border-slate-200 dark:border-[#272A33] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
            <div className="flex items-baseline sm:block gap-2">
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-[#8E95A2] font-medium">Starts from</p>
              <p className="text-sm sm:text-base md:text-lg font-black text-slate-900 dark:text-white">
                {formatDetailStartsPrice(currentMinPrice)}
              </p>
            </div>

            {/* 3 Horizontal Actions: Active Proxies | Purchase History | Buy Now */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-full sm:w-auto">
              {/* Action 1: Active Proxies */}
              <button
                type="button"
                onClick={() => handleSelectAction("active")}
                aria-pressed={secondaryView === "proxies" && categoryAction === "active"}
                className={`h-9 sm:h-10 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all inline-flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer border select-none ${
                  secondaryView === "proxies" && categoryAction === "active"
                    ? "bg-blue-500/15 border-blue-500/40 text-[#245BDB] dark:text-[#3B82F6] shadow-xs"
                    : "bg-slate-100/90 dark:bg-black border-slate-200 dark:border-[#2D313C] text-slate-700 dark:text-slate-300 hover:bg-slate-200/90 dark:hover:bg-zinc-900"
                }`}
                title={`View active ${categoryName} proxies`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#245BDB] dark:text-[#3B82F6]" />
                <span className="truncate">
                  <span className="hidden sm:inline">Active Proxies</span>
                  <span className="sm:hidden">Active</span>
                  {currentActiveProxies.length > 0 && ` (${currentActiveProxies.length})`}
                </span>
              </button>

              {/* Action 2: Purchase History */}
              <button
                type="button"
                onClick={() => handleSelectAction("history")}
                aria-pressed={secondaryView === "proxies" && categoryAction === "history"}
                className={`h-9 sm:h-10 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all inline-flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer border select-none ${
                  secondaryView === "proxies" && categoryAction === "history"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs"
                    : "bg-slate-100/90 dark:bg-black border-slate-200 dark:border-[#2D313C] text-slate-700 dark:text-slate-300 hover:bg-slate-200/90 dark:hover:bg-zinc-900"
                }`}
                title={`View previously purchased ${categoryName} proxies`}
              >
                <Clock className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  <span className="hidden sm:inline">Purchase History</span>
                  <span className="sm:hidden">History</span>
                  {currentHistoryProxies.length > 0 && ` (${currentHistoryProxies.length})`}
                </span>
              </button>

              {/* Action 3: Buy Now */}
              <Link
                href={`/buy?category=${selectedCategory}`}
                className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md shadow-emerald-600/20 border border-emerald-500/30 transition-all inline-flex items-center justify-center gap-1.5 sm:gap-2 select-none"
                title={`Buy ${categoryName} proxies`}
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span className="truncate">Buy Now</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DYNAMIC DATA WORKSPACE: Shows only the selected category's data */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5">
        {/* Selected Category: Active Proxies View */}
        {secondaryView === "proxies" && categoryAction === "active" && (
          <div>
            {currentActiveProxies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-black p-7 sm:p-8 text-center space-y-2.5">
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  No active {categoryName} proxies yet
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8E95A2] max-w-md mx-auto">
                  Tap <strong>Buy Now</strong> to deploy instant {categoryName.toLowerCase()} proxies with automated M-Pesa, Wallet, or Litecoin delivery.
                </p>
                <div className="pt-1.5">
                  <Link
                    href={`/buy?category=${selectedCategory}`}
                    className="inline-flex items-center justify-center gap-2 h-9 sm:h-10 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md shadow-emerald-600/20 transition-all"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Buy {categoryName} Now</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                {currentActiveProxies.map((proxy) => (
                  <ProxyCard
                    key={proxy.id}
                    proxy={proxy}
                    maxReplacements={maxReplacements}
                    replacementCooldownHours={replacementCooldownHours}
                    onRefresh={() => fetchData(false)}
                    onClaimProxy={handleClaimProxy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Selected Category: Purchase History View */}
        {secondaryView === "proxies" && categoryAction === "history" && (
          <div>
            {currentHistoryProxies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-black p-8 text-center space-y-1.5">
                <Clock className="h-7 w-7 text-slate-400 mx-auto mb-1.5" />
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  No {categoryName} purchase history yet
                </h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8E95A2] max-w-sm mx-auto">
                  Expired and refunded {categoryName.toLowerCase()} proxy records will appear here for your review and audit.
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                {currentHistoryProxies.map((proxy) => (
                  <ProxyCard
                    key={proxy.id}
                    proxy={proxy}
                    isExpired
                    maxReplacements={maxReplacements}
                    replacementCooldownHours={replacementCooldownHours}
                    onRefresh={() => fetchData(false)}
                    onClaimProxy={handleClaimProxy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Support Tickets View (When claiming a proxy) */}
        {secondaryView === "tickets" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#22252C]">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Support Tickets</h3>
              <button
                type="button"
                onClick={() => setSecondaryView("proxies")}
                className="text-xs font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline cursor-pointer"
              >
                &larr; Back to {categoryName} Proxies
              </button>
            </div>
            <CustomerTickets
              initialClaim={initialClaim}
              onClearInitialClaim={handleClearInitialClaim}
              onTicketCreated={() => fetchData(false)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
