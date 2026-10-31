"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { ProxyCard, type DashboardProxyItem } from "@/components/proxy-card"
import { CustomerTickets, type InitialProxyClaim } from "@/components/customer-tickets"
import type { ProxyCategory } from "@/lib/types"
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
  ShoppingCart,
  RefreshCw,
  Layers,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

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

function ProxyBadgeIcon({
  variant,
  label,
  size = "sm",
}: {
  variant: "blue" | "green" | "amber"
  label: string
  size?: "sm" | "lg"
}) {
  const gradientClass =
    variant === "blue"
      ? "from-[#4EA3FF] via-[#2E88FA] to-[#1568E6] shadow-blue-500/20"
      : variant === "green"
        ? "from-[#82EB7E] via-[#5BD865] to-[#38B848] shadow-emerald-500/20"
        : "from-[#FFD03B] via-[#FFB81C] to-[#F59E0B] shadow-amber-500/20"

  const textColor =
    variant === "blue"
      ? "text-[#1A73E8]"
      : variant === "green"
        ? "text-[#2EA440]"
        : "text-[#D97706]"

  const containerSize =
    size === "lg" ? "h-14 w-14 sm:h-16 sm:w-16 rounded-2xl" : "h-10 w-10 rounded-xl"
  const svgSize = size === "lg" ? "h-9 w-9 sm:h-10 sm:w-10" : "h-6 w-6"

  return (
    <div
      className={`${containerSize} bg-gradient-to-br ${gradientClass} shadow-md flex items-center justify-center shrink-0 select-none`}
    >
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 36 36" fill="none" className={svgSize} aria-hidden="true">
          <path
            d="M6.5 16.2C6.5 15.1 7.02 14.07 7.9 13.42L15.9 7.5C17.14 6.58 18.86 6.58 20.1 7.5L28.1 13.42C28.98 14.07 29.5 15.1 29.5 16.2V26.5C29.5 28.43 27.93 30 26 30H10C8.07 30 6.5 28.43 6.5 26.5V16.2Z"
            fill="white"
            fillOpacity="0.96"
          />
          <circle cx="25.5" cy="11.5" r="5.2" fill="white" />
          <circle
            cx="25.5"
            cy="11.5"
            r="2.2"
            fill={variant === "blue" ? "#1E7BF6" : variant === "green" ? "#3CC14C" : "#F59E0B"}
          />
        </svg>
        <span
          className={`absolute bottom-[3px] font-sans font-black tracking-tight leading-none ${textColor} ${
            size === "lg" ? "text-[9px] sm:text-[10px]" : "text-[7px]"
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  )
}

export function DashboardTabs() {
  const [activeProxies, setActiveProxies] = useState<DashboardProxyItem[]>([])
  const [expiredProxies, setExpiredProxies] = useState<DashboardProxyItem[]>([])
  const [purchasedEmails, setPurchasedEmails] = useState<PurchasedEmail[]>([])
  const [pricings, setPricings] = useState<LivePricingRecord[]>([])
  const [, setBalance] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())
  const [copiedItem, setCopiedItem] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  // Selected interactive top section (1: fb_marketplace, 2: residential, 3: static_isp)
  const [selectedSection, setSelectedSection] = useState<ProxyCategory>("fb_marketplace")
  // Lower workspace view ("section" shows active proxies for tapped card, or "all" | "expired" | "emails" | "tickets")
  const [workspaceView, setWorkspaceView] = useState<"section" | "all" | "expired" | "emails" | "tickets">("section")
  const [initialClaim, setInitialClaim] = useState<InitialProxyClaim | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const sectionParam = params.get("section")
      const tabParam = params.get("tab")

      if (sectionParam === "fb_marketplace" || sectionParam === "residential" || sectionParam === "static_isp") {
        setSelectedSection(sectionParam)
        setWorkspaceView("section")
      } else if (tabParam === "static_isp") {
        setSelectedSection("static_isp")
        setWorkspaceView("section")
      } else if (tabParam === "residential") {
        setSelectedSection("residential")
        setWorkspaceView("section")
      } else if (tabParam === "fb_marketplace") {
        setSelectedSection("fb_marketplace")
        setWorkspaceView("section")
      } else if (tabParam === "expired" || tabParam === "emails" || tabParam === "tickets") {
        setWorkspaceView(tabParam)
      } else if (tabParam === "active") {
        setWorkspaceView("all")
      }
    }
  }, [])

  const fetchData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true)
    try {
      const [activeRes, expiredRes, emailsRes, balanceRes, pricingRes] = await Promise.all([
        fetch("/api/user/proxies?type=active", { cache: "no-store" }),
        fetch("/api/user/proxies?type=expired", { cache: "no-store" }),
        fetch("/api/user/emails", { cache: "no-store" }),
        fetch("/api/user/balance", { cache: "no-store" }),
        fetch("/api/pricing", { cache: "no-store" }),
      ])

      const [activeData, expiredData, emailsData, balanceData, pricingData] = await Promise.all([
        activeRes.json(),
        expiredRes.json(),
        emailsRes.json(),
        balanceRes.json(),
        pricingRes.ok ? pricingRes.json() : Promise.resolve({ pricing: [] }),
      ])

      const fetchedActive: DashboardProxyItem[] = activeData.proxies || []
      setActiveProxies(fetchedActive)
      setExpiredProxies(expiredData.proxies || [])
      setPurchasedEmails(emailsData.emails || [])
      setPricings(pricingData.pricing || [])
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
            if (hasFb) setSelectedSection("fb_marketplace")
            else if (hasRes) setSelectedSection("residential")
            else if (hasStatic) setSelectedSection("static_isp")
          }
        }
        return false
      })
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
      setLoading(false)
    } finally {
      if (isManualRefresh) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => fetchData(false), 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const handleSelectSection = (section: ProxyCategory) => {
    setSelectedSection(section)
    if (workspaceView !== "section") {
      setWorkspaceView("section")
    }
  }

  const handleClaimProxy = useCallback(
    (proxy: DashboardProxyItem, mode: "refund" | "replacement") => {
      const proxyLabel = `#${proxy.uniqueCode || proxy.id.slice(-4)} (${proxy.ip}:${proxy.port} — ${proxy.country})`
      setInitialClaim({
        purchaseId: proxy.id,
        proxyLabel,
        mode,
      })
      setWorkspaceView("tickets")
    },
    []
  )

  const handleClearInitialClaim = useCallback(() => {
    setInitialClaim(null)
  }, [])

  // Separate active proxy pools per category
  const fbProxies = activeProxies.filter((p) => p.category === "fb_marketplace")
  const residentialProxies = activeProxies.filter((p) => !p.category || p.category === "residential")
  const staticIspProxies = activeProxies.filter((p) => p.category === "static_isp")

  // Separate live dynamic pricing per category (controlled from Admin Console without code edits)
  const getCategoryMinPrice = (cat: ProxyCategory): number | null => {
    const matches = pricings.filter((p) => {
      if (cat === "static_isp") return p.category === "static_isp"
      if (cat === "fb_marketplace") return p.category === "fb_marketplace"
      return !p.category || p.category === "residential"
    })
    const validPrices = matches.map((m) => Number(m.daily)).filter((n) => Number.isFinite(n) && n > 0)
    if (validPrices.length === 0) return null
    return Math.min(...validPrices)
  }

  const fbMinPrice = getCategoryMinPrice("fb_marketplace")
  const resMinPrice = getCategoryMinPrice("residential")
  const ispMinPrice = getCategoryMinPrice("static_isp")

  const formatCardFromPrice = (minPrice: number | null, unitSuffix = "/IP") => {
    if (minPrice === null) return "Check Live Pricing"
    return `From KES ${minPrice.toLocaleString()}${unitSuffix}`
  }

  const formatDetailStartsPrice = (minPrice: number | null, unitSuffix = "/IP") => {
    if (minPrice === null) return "View Pricing"
    return `KES ${minPrice.toLocaleString()}${unitSuffix}`
  }

  const currentSectionProxies =
    selectedSection === "fb_marketplace"
      ? fbProxies
      : selectedSection === "residential"
        ? residentialProxies
        : staticIspProxies

  const currentMinPrice =
    selectedSection === "fb_marketplace"
      ? fbMinPrice
      : selectedSection === "residential"
        ? resMinPrice
        : ispMinPrice

  const latestExpiryText = (() => {
    if (currentSectionProxies.length === 0) return "--"
    const timestamps = currentSectionProxies
      .map((p) => new Date(p.expiresAt).getTime())
      .filter((t) => !Number.isNaN(t))
    if (timestamps.length === 0) return "--"
    const maxTs = Math.max(...timestamps)
    return new Date(maxTs).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  })()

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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 rounded-xl bg-slate-50 dark:bg-[#191B22] border border-slate-200 dark:border-[#262934]">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Showing <strong>{list.length}</strong> active endpoint(s)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopyAll(list)}
            className="h-8 text-xs font-bold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934]"
          >
            {copiedAll ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
            {copiedAll ? "Copied All" : "Copy All"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadTxt(list, slug)}
            className="h-8 text-xs font-bold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934]"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-[#3B82F6]" />
            Export .TXT
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadCsv(list, slug)}
            className="h-8 text-xs font-bold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934]"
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
      <div className="flex items-center justify-center py-24 bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] rounded-2xl">
        <Loader2 className="h-6 w-6 animate-spin text-[#2E90FA]" />
      </div>
    )
  }

  const sectionAccentPill =
    selectedSection === "fb_marketplace"
      ? "bg-[#2E90FA]"
      : selectedSection === "residential"
        ? "bg-[#5BD865]"
        : "bg-[#FFC82C]"

  const sectionMetricText =
    selectedSection === "fb_marketplace"
      ? "text-[#2E90FA]"
      : selectedSection === "residential"
        ? "text-[#63E26C]"
        : "text-[#FFC82C]"

  const sectionLogTitle =
    selectedSection === "fb_marketplace"
      ? "Facebook Marketplace Proxies"
      : selectedSection === "residential"
        ? "Premium Residential Proxies"
        : "Static Residential / ISP Proxies"

  return (
    <div className="space-y-2">
      {/* 1. TOP 3-CARD INTERACTIVE PRODUCT SELECTOR STRIP */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-slate-50/90 dark:bg-[#141519] p-2">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {/* Card 1: Section 1 — Facebook Marketplace */}
          <button
            type="button"
            onClick={() => handleSelectSection("fb_marketplace")}
            aria-pressed={selectedSection === "fb_marketplace"}
            className={`group text-left rounded-xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3.5 ${
              selectedSection === "fb_marketplace"
                ? "bg-white dark:bg-[#202229] border-slate-300 dark:border-[#343844] shadow-md"
                : "bg-white/40 dark:bg-[#141519] border-slate-200/80 dark:border-[#23262F] hover:bg-white dark:hover:bg-[#1B1D24]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <ProxyBadgeIcon variant="blue" label="FB" size="sm" />
              {fbProxies.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#2E90FA]/15 text-[#2E90FA]">
                  {fbProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                Facebook Marketplace Proxies
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8E95A2] mt-1">
                {formatCardFromPrice(fbMinPrice)}
              </p>
            </div>
          </button>

          {/* Card 2: Section 2 — Premium Residential Proxies */}
          <button
            type="button"
            onClick={() => handleSelectSection("residential")}
            aria-pressed={selectedSection === "residential"}
            className={`group text-left rounded-xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3.5 ${
              selectedSection === "residential"
                ? "bg-white dark:bg-[#202229] border-slate-300 dark:border-[#343844] shadow-md"
                : "bg-white/40 dark:bg-[#141519] border-slate-200/80 dark:border-[#23262F] hover:bg-white dark:hover:bg-[#1B1D24]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <ProxyBadgeIcon variant="green" label="IP" size="sm" />
              {residentialProxies.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 dark:text-[#63E26C]">
                  {residentialProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                Premium Residential Proxies
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8E95A2] mt-1">
                {formatCardFromPrice(resMinPrice)}
              </p>
            </div>
          </button>

          {/* Card 3: Section 3 — Static Residential / ISP Proxies */}
          <button
            type="button"
            onClick={() => handleSelectSection("static_isp")}
            aria-pressed={selectedSection === "static_isp"}
            className={`group text-left rounded-xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3.5 ${
              selectedSection === "static_isp"
                ? "bg-white dark:bg-[#202229] border-slate-300 dark:border-[#343844] shadow-md"
                : "bg-white/40 dark:bg-[#141519] border-slate-200/80 dark:border-[#23262F] hover:bg-white dark:hover:bg-[#1B1D24]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <ProxyBadgeIcon variant="amber" label="ISP" size="sm" />
              {staticIspProxies.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 dark:text-[#FFC82C]">
                  {staticIspProxies.length} Active
                </span>
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                Static Residential / ISP Proxies
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-[#8E95A2] mt-1">
                {formatCardFromPrice(ispMinPrice)}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC SECTION DETAIL CARD BELOW (Updates when Card 1, 2, or 3 is tapped) */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-5 sm:p-6 transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left Banner Content + Dotted Price/Action Bar */}
          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {selectedSection === "fb_marketplace" && (
                <>
                  <ProxyBadgeIcon variant="blue" label="FB" size="lg" />
                  <div className="space-y-1.5 min-w-0">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#2E90FA]/12 text-[#2E90FA] border border-[#2E90FA]/25">
                      Bambi Proxy
                    </span>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                      PREMIUM RESIDENTIAL PROXIES FOR FACEBOOK MARKETPLACE
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                      Reliable Residential Proxy Solutions for Facebook Marketplace Listing Activities.
                    </p>
                  </div>
                </>
              )}

              {selectedSection === "residential" && (
                <>
                  <ProxyBadgeIcon variant="green" label="IP" size="lg" />
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                      PREMIUM RESIDENTIAL PROXIES
                    </h3>
                    <p className="text-xs font-extrabold tracking-wide text-slate-700 dark:text-slate-200">
                      IDEAL FOR REMOTE WORK &amp; ONLINE BUSINESS ACTIVITIES
                    </p>
                    <p className="text-[11px] sm:text-xs font-extrabold tracking-wider text-emerald-600 dark:text-[#63E26C]">
                      HIGH-SPEED • STABLE • UNUSED • NON-BLACKLISTED
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                      Get access to premium-quality residential proxies designed to deliver speed, stability, and reliable connectivity.
                    </p>
                  </div>
                </>
              )}

              {selectedSection === "static_isp" && (
                <>
                  <ProxyBadgeIcon variant="amber" label="ISP" size="lg" />
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                      STATIC RESIDENTIAL / ISP PROXIES
                    </h3>
                    <p className="text-xs font-extrabold tracking-wide text-amber-600 dark:text-[#FFC82C]">
                      PREMIUM ISP PROXIES WITH UNLIMITED SESSIONS &amp; STATE/CITY TARGETING
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
                      Get fast, private, and reliable connections with a dedicated IP address that&apos;s yours alone. Enjoy premium ISP providers, unlimited sessions, precise state and city targeting, and reliable performance for secure automation and web scraping.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Dotted Separator + Live Price & [ BUY NOW ] + [ Go to Pricing ] */}
            <div className="mt-5 pt-4 border-t border-dashed border-slate-200 dark:border-[#272A33] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-[#8E95A2]">Starts from</p>
                <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {formatDetailStartsPrice(currentMinPrice)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <Link
                  href={`/buy?category=${selectedSection}`}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide shadow-md shadow-emerald-600/20 transition-all"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80] ring-2 ring-white/30 shrink-0" />
                  <span>BUY NOW</span>
                </Link>

                <Link
                  href="/pricing"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-[#2D313C] bg-slate-50 dark:bg-[#202229] hover:bg-slate-100 dark:hover:bg-[#282B34] text-slate-800 dark:text-white text-xs font-semibold transition-all"
                >
                  <span>Go to Pricing</span>
                  <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Status & Top-Up Box (Matches Reference Screenshots) */}
          <div className="w-full lg:w-[290px] shrink-0 rounded-2xl border border-slate-200 dark:border-[#262932] overflow-hidden">
            <div className="bg-slate-50 dark:bg-[#202229] px-5 py-4">
              <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
                {selectedSection === "static_isp" ? "Dedicated ISP IPs" : "Remaining IPs"}
              </p>
              <p className={`text-2xl sm:text-[28px] font-extrabold mt-1 leading-tight ${sectionMetricText}`}>
                {currentSectionProxies.length} IPs
              </p>
            </div>
            <div className="bg-white dark:bg-[#181A20] px-5 py-3.5 border-t border-slate-200 dark:border-[#262932] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 dark:text-[#8E95A2]">Expiry Date</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {latestExpiryText}
                </p>
              </div>
              <Link
                href="/topup"
                className="h-9 px-4 rounded-xl bg-[#1668DC] hover:bg-[#1D74F2] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 transition-colors shadow-sm"
              >
                Top Up
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CONNECTED PROXIES & WORKSPACE PANEL */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-6 space-y-5">
        {/* Header Bar with Colored Pill + Workspace Switcher + Refresh */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#22252C]">
          <div className="flex items-center justify-between md:justify-start gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className={`h-4 w-1.5 rounded-full ${sectionAccentPill}`} />
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {workspaceView === "section"
                  ? `${sectionLogTitle} (${currentSectionProxies.length})`
                  : workspaceView === "all"
                    ? `All Active Proxies (${activeProxies.length})`
                    : workspaceView === "expired"
                      ? `Purchase History (${expiredProxies.length})`
                      : workspaceView === "emails"
                        ? `Purchased Emails (${purchasedEmails.length})`
                        : "Support Tickets"}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => fetchData(true)}
              title="Refresh endpoints"
              className="md:hidden h-8 w-8 rounded-lg border border-slate-200 dark:border-[#282B34] bg-slate-50 dark:bg-[#1B1D24] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWorkspaceView("section")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                workspaceView === "section"
                  ? "bg-[#245BDB] text-white"
                  : "bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Selected Category ({currentSectionProxies.length})
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceView("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                workspaceView === "all"
                  ? "bg-[#245BDB] text-white"
                  : "bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>All Active ({activeProxies.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceView("expired")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                workspaceView === "expired"
                  ? "bg-[#245BDB] text-white"
                  : "bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>History ({expiredProxies.length})</span>
            </button>

            {purchasedEmails.length > 0 && (
              <button
                type="button"
                onClick={() => setWorkspaceView("emails")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  workspaceView === "emails"
                    ? "bg-[#245BDB] text-white"
                    : "bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Emails ({purchasedEmails.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setWorkspaceView("tickets")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                workspaceView === "tickets"
                  ? "bg-[#245BDB] text-white"
                  : "bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>Tickets</span>
            </button>

            <Link
              href="/dashboard/settings"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-[#1D1F26] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#2E90FA]" />
              <span className="hidden sm:inline">SOCKS5 Auth</span>
            </Link>

            <button
              type="button"
              onClick={() => fetchData(true)}
              title="Refresh endpoints"
              className="hidden md:flex h-8 w-8 rounded-lg border border-slate-200 dark:border-[#282B34] bg-slate-50 dark:bg-[#1D1F26] items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Workspace View Body */}
        {workspaceView === "section" && (
          <div>
            {renderExportToolbar(currentSectionProxies, selectedSection)}
            {currentSectionProxies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-[#181A20] p-8 sm:p-10 text-center space-y-3">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  No active {sectionLogTitle} yet
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8E95A2] max-w-md mx-auto">
                  Tap <strong>BUY NOW</strong> to deploy instant {sectionLogTitle.toLowerCase()} with automated M-Pesa, Wallet, or Litecoin delivery.
                </p>
                <div className="pt-1">
                  <Link
                    href={`/buy?category=${selectedSection}`}
                    className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide shadow-md shadow-emerald-600/20 transition-all"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80] ring-2 ring-white/30" />
                    <span>BUY NOW</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {currentSectionProxies.map((proxy) => (
                  <ProxyCard
                    key={proxy.id}
                    proxy={proxy}
                    onRefresh={() => fetchData(false)}
                    onClaimProxy={handleClaimProxy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {workspaceView === "all" && (
          <div>
            {renderExportToolbar(activeProxies, "all-active")}
            {activeProxies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-[#181A20] p-8 sm:p-10 text-center space-y-3">
                <p className="text-sm font-bold text-slate-900 dark:text-white">No Active Proxies</p>
                <p className="text-xs text-slate-500 dark:text-[#8E95A2] max-w-md mx-auto">
                  Select any category above and tap <strong>BUY NOW</strong> to get started.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activeProxies.map((proxy) => (
                  <ProxyCard
                    key={proxy.id}
                    proxy={proxy}
                    onRefresh={() => fetchData(false)}
                    onClaimProxy={handleClaimProxy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {workspaceView === "expired" && (
          <div>
            {expiredProxies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-[#181A20] p-10 text-center">
                <Clock className="h-9 w-9 text-slate-400 mx-auto mb-2.5" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">No Purchase History Yet</h4>
                <p className="text-xs text-slate-500 dark:text-[#8E95A2]">
                  Expired and refunded proxy records appear here so you can review notes and history.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {expiredProxies.map((proxy) => (
                  <ProxyCard
                    key={proxy.id}
                    proxy={proxy}
                    isExpired
                    onRefresh={() => fetchData(false)}
                    onClaimProxy={handleClaimProxy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {workspaceView === "emails" && (
          <div className="space-y-4">
            {purchasedEmails.map((email) => {
              const passwordVisible = visiblePasswords.has(email.id)
              const handleCopy = (text: string, type: string) => {
                navigator.clipboard.writeText(text)
                setCopiedItem(`${email.id}-${type}`)
                setTimeout(() => setCopiedItem(null), 2000)
              }
              const togglePasswordVisibility = () => {
                setVisiblePasswords((prev) => {
                  const newSet = new Set(prev)
                  if (newSet.has(email.id)) newSet.delete(email.id)
                  else newSet.add(email.id)
                  return newSet
                })
              }

              return (
                <Card
                  key={email.id}
                  className="bg-slate-50 dark:bg-[#181A20] border border-slate-200 dark:border-[#262932] rounded-xl"
                >
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-[#121419] border border-slate-200 dark:border-[#262932] p-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Email Address</p>
                        <p className="font-semibold text-sm break-all">{email.emailAddress}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(email.emailAddress, "email")}>
                        <Copy className={`h-4 w-4 ${copiedItem === `${email.id}-email` ? "text-[#3B82F6]" : "text-slate-400"}`} />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-[#121419] border border-slate-200 dark:border-[#262932] p-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Password</p>
                        <p className="font-mono text-sm font-semibold">
                          {passwordVisible ? email.password : "••••••••••••"}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={togglePasswordVisibility}>
                          {passwordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleCopy(email.password, "password")}>
                          <Copy className={`h-4 w-4 ${copiedItem === `${email.id}-password` ? "text-[#3B82F6]" : "text-slate-400"}`} />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {workspaceView === "tickets" && (
          <CustomerTickets
            initialClaim={initialClaim}
            onClearInitialClaim={handleClearInitialClaim}
            onTicketCreated={() => fetchData(false)}
          />
        )}
      </div>
    </div>
  )
}
