"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/components/ui/use-toast"
import { MpesaCheckoutModal } from "@/components/mpesa-checkout-modal"
import {
  Loader2,
  CheckCircle,
  AlertCircle,
  Wallet,
  Smartphone,
  Globe,
  Server,
  Receipt,
  Zap,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Sparkles
} from "lucide-react"
import type { ProxyCategory } from "@/lib/types"
import { ProxyPackageMatrix } from "@/components/proxy-package-matrix"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"

export function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
    </svg>
  )
}

interface PricingItem {
  country: string
  countryCode: string
  daily: number
  category?: ProxyCategory
  durationDays?: number
}

interface AvailableProxy {
  id: string
  country: string
  category?: string
  expiresAt: string
}

interface ProxyPurchaseFormProps {
  pricing: PricingItem[]
  initialPackages?: ProxyPackage[]
  userId?: string
  initialCategory?: ProxyCategory
  initialCountry?: string
  initialPackageId?: string
  ltcAddress?: string
  kesToUsdRate?: number
}

const MpesaWhiteIcon = () => (
  <svg viewBox="0 0 100 100" className="h-4 w-4 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent" />
    <path d="M20 70V30L42 54L64 30V70" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="82" cy="50" r="10" fill="currentColor" />
  </svg>
)

export function ProxyPurchaseForm({
  pricing,
  initialPackages = [],
  userId,
  initialCategory = "residential",
  initialCountry = "",
  initialPackageId = "",
  ltcAddress = "",
  kesToUsdRate = 130,
}: ProxyPurchaseFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [category, setCategory] = useState<ProxyCategory>(initialCategory)
  const [country, setCountry] = useState(initialCountry)
  const quantity = 1
  const [packages, setPackages] = useState<ProxyPackage[]>(initialPackages)
  const [livePricing, setLivePricing] = useState<PricingItem[]>(pricing)
  const [selectedPackageId, setSelectedPackageId] = useState<string>(initialPackageId || "")
  const [purchaseStep, setPurchaseStep] = useState<"package" | "checkout">(
    initialPackageId ? "checkout" : "package"
  )
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "balance">("mpesa")
  const [manualOverride, setManualOverride] = useState<"mpesa" | "balance" | null>(null)
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [stockCount, setStockCount] = useState<number>(0)
  const [, setAvailableProxy] = useState<AvailableProxy | null>(null)
  const [locations, setLocations] = useState<Array<{ country: string; countryCode?: string; stockCount: number; inStock: boolean }>>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [error, setError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "success" | "failed">("idle")
  const [balance, setBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)

  const isPackageMode = category === "residential" || category === "static_isp" || category === "fb_marketplace"

  // Real-time silent background data synchronization for packages, pricing, balance, and locations
  useEffect(() => {
    let isMounted = true

    const syncRealtimeData = async () => {
      try {
        const [pkgRes, pricingRes, balanceRes, locRes] = await Promise.all([
          fetch("/api/proxy-packages", { cache: "no-store" }),
          fetch("/api/pricing", { cache: "no-store" }),
          fetch("/api/user/balance", { cache: "no-store" }),
          fetch(`/api/proxies/locations?category=${category}${userId ? `&userId=${userId}` : ""}`, { cache: "no-store" }),
        ])

        if (pkgRes.ok) {
          const pkgData = await pkgRes.json()
          if (isMounted && pkgData.packages && Array.isArray(pkgData.packages)) {
            setPackages(pkgData.packages)
          }
        }

        if (pricingRes.ok) {
          const pData = await pricingRes.json()
          if (isMounted && pData.pricing && Array.isArray(pData.pricing)) {
            setLivePricing(pData.pricing)
          }
        }

        if (balanceRes.ok) {
          const bData = await balanceRes.json()
          if (isMounted && bData.balance !== undefined) {
            setBalance(bData.balance)
            setBalanceLoading(false)
          }
        }

        if (locRes.ok) {
          const locData = await locRes.json()
          if (isMounted && locData.locations && Array.isArray(locData.locations)) {
            setLocations(locData.locations)
          }
        }
      } catch {
        // Silent background fallback
      }
    }

    // Run initial background sync
    syncRealtimeData()

    // Interval sync every 10 seconds for realtime database updates
    const interval = setInterval(syncRealtimeData, 10000)

    // Immediate sync when tab becomes active / window focused
    const handleFocus = () => {
      syncRealtimeData()
    }
    window.addEventListener("focus", handleFocus)

    return () => {
      isMounted = false
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  // Active packages for current category with rock-solid defaults fallback
  const rawCategoryPackages = packages.filter(
    (p) => p.category === category && p.isEnabled !== false
  )

  const activeCategoryPackages =
    rawCategoryPackages.length > 0
      ? rawCategoryPackages
      : category === "fb_marketplace"
      ? DEFAULT_FB_MARKETPLACE_PACKAGES
      : category === "static_isp"
      ? DEFAULT_STATIC_ISP_GB_PACKAGES
      : DEFAULT_RESIDENTIAL_IP_PACKAGES

  // Auto-selected package for package mode
  const selectedPkg =
    activeCategoryPackages.find(
      (p) => p.packageId === selectedPackageId || p._id === selectedPackageId
    ) ||
    activeCategoryPackages.find((p) => p.isPopular) ||
    activeCategoryPackages[0] ||
    null

  // Filter pricing options strictly by the active category for fb_marketplace
  const filteredPricing = livePricing.filter((p) => {
    if (category === "static_isp") return p.category === "static_isp"
    if (category === "fb_marketplace") return p.category === "fb_marketplace"
    return !p.category || p.category === "residential"
  })

  // Selected pricing item for fb_marketplace
  const selectedPricing = filteredPricing.find((p) => p.country === country) || null

  const unitPrice = isPackageMode
    ? selectedPkg ? selectedPkg.unitPriceUsd : 0
    : selectedPricing ? selectedPricing.daily : 0

  const totalPrice = isPackageMode
    ? selectedPkg ? (selectedPkg.totalKes || Math.round(selectedPkg.totalUsd * kesToUsdRate)) : 0
    : unitPrice * quantity

  const hasEnoughBalance = !balanceLoading && totalPrice > 0 && balance >= totalPrice

  // Smart Payment Method Auto-Selection & Switching
  useEffect(() => {
    if (balanceLoading) return

    // If user has manually switched:
    if (manualOverride === "mpesa") {
      setPaymentMethod("mpesa")
      return
    }

    if (manualOverride === "balance") {
      // If user had manually selected wallet but total price exceeds balance, fallback to mpesa
      if (totalPrice > 0 && balance < totalPrice) {
        setManualOverride(null)
        setPaymentMethod("mpesa")
        return
      }
      setPaymentMethod("balance")
      return
    }

    // Default smart auto-selection:
    // If balance is enough, auto-select wallet; otherwise auto-select mpesa
    if (totalPrice > 0 && balance >= totalPrice) {
      setPaymentMethod("balance")
    } else {
      setPaymentMethod("mpesa")
    }
  }, [balance, totalPrice, balanceLoading, manualOverride])

  // Helper to switch category and persist in localStorage + URL for refresh preservation
  const handleCategorySelect = (newCat: ProxyCategory) => {
    setCategory(newCat)
    setPurchaseStep("package")
    setSelectedPackageId("")
    try {
      localStorage.setItem("bambi_proxy_category", newCat)
      const url = new URL(window.location.href)
      url.searchParams.set("category", newCat)
      url.searchParams.delete("packageId")
      window.history.replaceState(null, "", url.toString())
    } catch { }
  }

  // Restore previous category on page refresh / initial load
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const catParam = params.get("category")
      if (catParam === "fb_marketplace" || catParam === "residential" || catParam === "static_isp") {
        setCategory(catParam)
        try {
          localStorage.setItem("bambi_proxy_category", catParam)
        } catch { }
      } else {
        try {
          const saved = localStorage.getItem("bambi_proxy_category") as ProxyCategory | null
          if (saved === "fb_marketplace" || saved === "residential" || saved === "static_isp") {
            setCategory(saved)
            const url = new URL(window.location.href)
            url.searchParams.set("category", saved)
            window.history.replaceState(null, "", url.toString())
          } else {
            // First time visit without saved category: default to residential
            setCategory("residential")
            const url = new URL(window.location.href)
            url.searchParams.set("category", "residential")
            window.history.replaceState(null, "", url.toString())
          }
        } catch {
          setCategory("residential")
        }
      }
    }
  }, [])

  // Fetch locations whenever category changes
  const fetchLocationsForCategory = async (targetCategory: ProxyCategory) => {
    setLocationsLoading(true)
    try {
      const url = new URL("/api/proxies/locations", window.location.origin)
      url.searchParams.set("category", targetCategory)
      if (userId) {
        url.searchParams.set("userId", userId)
      }
      const res = await fetch(url.toString(), { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        if (data.locations && Array.isArray(data.locations)) {
          setLocations(data.locations)
          setCountry((prev) => {
            if (prev && data.locations.some((l: any) => l.country.toLowerCase() === prev.toLowerCase())) {
              return prev
            }
            const inStockItem = data.locations.find((l: any) => l.inStock)
            return inStockItem ? inStockItem.country : (data.locations[0]?.country || "")
          })
        }
      }
    } catch {
      // Fallback to filteredPricing if location endpoint fails
      if (filteredPricing.length > 0) {
        setCountry((prev) => {
          if (prev && filteredPricing.some((p) => p.country === prev)) return prev
          return filteredPricing[0].country
        })
      }
    } finally {
      setLocationsLoading(false)
    }
  }

  // Initial and category-switch location fetching
  useEffect(() => {
    fetchLocationsForCategory(category)
  }, [category])

  useEffect(() => {
    fetchBalance()
  }, [])

  // Check live availability whenever country or category changes
  useEffect(() => {
    if (country) {
      checkAvailability()
    } else {
      setAvailable(null)
      setStockCount(0)
      setAvailableProxy(null)
    }
  }, [country, category])

  const fetchBalance = async () => {
    try {
      const res = await fetch("/api/user/balance", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        setBalance(data.balance || 0)
      }
    } catch {
      // User might not be logged in
    } finally {
      setBalanceLoading(false)
    }
  }

  const checkAvailability = async () => {
    if (!country) {
      setAvailable(null)
      setStockCount(0)
      setAvailableProxy(null)
      return
    }
    setChecking(true)
    try {
      const url = new URL("/api/proxies/available", window.location.origin)
      url.searchParams.set("country", country)
      url.searchParams.set("category", category)
      url.searchParams.set("excludeUsed", "true")
      if (userId) {
        url.searchParams.set("userId", userId)
      }
      const res = await fetch(url.toString(), { cache: "no-store" })
      const data = await res.json()
      setAvailable(Boolean(data.available))
      setStockCount(data.count || 0)
      if (data.available && data.proxy) {
        setAvailableProxy(data.proxy)
      } else {
        setAvailableProxy(null)
      }
    } catch {
      setAvailable(null)
      setStockCount(0)
      setAvailableProxy(null)
    } finally {
      setChecking(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (isPackageMode) {
      if (!selectedPkg) {
        setError("Please select a package first")
        return
      }

      if (!country) {
        setError("Please select a proxy location / country first")
        return
      }

      if (available === false) {
        setError(`No active ${currentCat.name} proxies currently available in ${country}. Please select another location.`)
        return
      }

      if (paymentMethod === "mpesa") {
        setIsMpesaModalOpen(true)
        return
      }

      setLoading(true)
      setPaymentStatus("idle")

      try {
        const orderRes = await fetch("/api/orders/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category,
            packageId: selectedPkg.packageId,
            country,
            paymentMethod: "balance",
            excludeUsed: true,
          }),
        })

        const orderData = await orderRes.json()

        if (!orderRes.ok) {
          setError(orderData.error || "Failed to create order")
          setPaymentStatus("idle")
          setLoading(false)
          return
        }

        if (orderData.paid) {
          const chargedPrice = orderData.order?.price || totalPrice
          setBalance((prev) => Math.max(0, prev - chargedPrice))
          setPaymentStatus("success")
          setTimeout(() => {
            window.location.href = `/dashboard?section=${category}`
          }, 1500)
          return
        }
      } catch {
        setError("An unexpected network error occurred")
        setPaymentStatus("failed")
        setLoading(false)
      }
      return
    }

    if (paymentMethod === "mpesa") {
      if (!country) {
        setError("Please select a country / region first")
        return
      }
      if (available === false) {
        setError("No proxies available in this region currently")
        return
      }
      setIsMpesaModalOpen(true)
      return
    }

    if (!country) {
      setError("Please select a country / region first")
      return
    }
    if (available === false) {
      setError("No proxies available in this region currently")
      return
    }

    setLoading(true)
    setPaymentStatus("idle")

    try {
      const orderRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          category,
          quantity: 1,
          duration: "daily",
          paymentMethod: "balance",
          excludeUsed: true,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        setError(orderData.error || "Failed to create order")
        setPaymentStatus("idle")
        setLoading(false)
        return
      }

      // If paid with wallet balance, update local balance & redirect
      if (orderData.paid) {
        const chargedPrice = orderData.order?.price || totalPrice
        setBalance((prev) => Math.max(0, prev - chargedPrice))
        setPaymentStatus("success")
        setTimeout(() => {
          window.location.href = `/dashboard?section=${category}`
        }, 1500)
        return
      }
    } catch {
      setError("An unexpected network error occurred")
      setPaymentStatus("failed")
      setLoading(false)
    }
  }

  const categoryDetails = {
    residential: {
      name: "Premium Residential Proxies",
      tag: "21 IP Packages",
      color: "#245BDB",
      bgColor: "bg-[#245BDB]/10 text-[#00E5FF] border-[#245BDB]/30",
      activeRing: "border-[#245BDB] ring-2 ring-[#00E5FF]/40 bg-[#12151F] text-white shadow-lg shadow-blue-900/20",
      icon: Globe,
      defaultDuration: "24 Hours (Daily)",
    },
    static_isp: {
      name: "Static Residential / ISP Proxies",
      tag: "Dedicated Datacenter",
      color: "#00E5FF",
      bgColor: "bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF]/30",
      activeRing: "border-[#00E5FF] ring-2 ring-[#00E5FF]/40 bg-[#12151F] text-white shadow-lg shadow-cyan-900/20",
      icon: Server,
      defaultDuration: "30 Days (Dedicated)",
    },
    fb_marketplace: {
      name: "Facebook Marketplace Proxies",
      tag: "Daily / Weekly / Monthly",
      color: "#1877F2",
      bgColor: "bg-[#1877F2]/10 text-[#1877F2] border-[#1877F2]/30",
      activeRing: "border-[#1877F2] ring-2 ring-[#1877F2]/40 bg-[#12151F] text-white shadow-lg shadow-blue-900/20",
      icon: FacebookIcon,
      defaultDuration: "24 Hours (Daily)",
    },
  }

  const currentCat = categoryDetails[category]

  if (pricing.length === 0 && packages.length === 0) {
    return (
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500 mb-2.5 opacity-70" />
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
          No proxy inventory currently listed. Please check back shortly.
        </p>
      </div>
    )
  }

  // Helper 1: Category Selector (Step 1)
  const renderCategorySelector = () => (
    <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">1</span>
          Select Proxy Category
        </Label>
        <span className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2]">
          3 Types Available
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-full">
        {/* Option 1: Premium Residential */}
        <button
          type="button"
          onClick={() => handleCategorySelect("residential")}
          className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 select-none min-w-0 ${category === "residential"
            ? categoryDetails.residential.activeRing
            : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
            }`}
        >
          <div className="flex items-center justify-between gap-1">
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-[#245BDB]/20 text-[#00E5FF] flex items-center justify-center shrink-0 border border-[#245BDB]/40 shadow-xs shadow-blue-500/20">
              <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#00E5FF]" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#245BDB]/20 text-[#00E5FF] border border-[#245BDB]/30 shrink-0">
              21 Packages
            </span>
          </div>
          <div className="min-w-0">
            <h4 className="text-[11px] sm:text-xs md:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">
              Residential Proxies
            </h4>
            <p className="text-[9px] sm:text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
              Clean residential pool
            </p>
          </div>
        </button>

        {/* Option 2: Static ISP */}
        <button
          type="button"
          onClick={() => handleCategorySelect("static_isp")}
          className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 select-none min-w-0 ${category === "static_isp"
            ? categoryDetails.static_isp.activeRing
            : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
            }`}
        >
          <div className="flex items-center justify-between gap-1">
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-[#00E5FF]/15 text-[#00E5FF] flex items-center justify-center shrink-0 border border-[#00E5FF]/30 shadow-xs shadow-cyan-500/20">
              <Server className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20 shrink-0">
              30-Day ISP
            </span>
          </div>
          <div className="min-w-0">
            <h4 className="text-[11px] sm:text-xs md:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">
              Static ISP Proxies
            </h4>
            <p className="text-[9px] sm:text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
              Dedicated ISP datacenter
            </p>
          </div>
        </button>

        {/* Option 3: Facebook Marketplace */}
        <button
          type="button"
          onClick={() => handleCategorySelect("fb_marketplace")}
          className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 select-none min-w-0 ${category === "fb_marketplace"
            ? categoryDetails.fb_marketplace.activeRing
            : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
            }`}
        >
          <div className="flex items-center justify-between gap-1">
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-xs shadow-[#1877F2]/30">
              <FacebookIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[#1877F2]/20 text-white border border-[#1877F2]/40 shrink-0">
              3 Plans
            </span>
          </div>
          <div className="min-w-0">
            <h4 className="text-[11px] sm:text-xs md:text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              FB Marketplace
            </h4>
            <p className="text-[9px] sm:text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate">
              Residential for Facebook
            </p>
          </div>
        </button>
      </div>
    </div>
  )

  // Helper 2: Country / Location Selector
  const renderCountrySelector = (stepNumber = "2") => {
    const displayLocations =
      locations.length > 0
        ? locations
        : filteredPricing.map((p) => ({
            country: p.country,
            countryCode: p.countryCode,
            stockCount: p.country === country && stockCount > 0 ? stockCount : 0,
            inStock: p.country === country ? Boolean(available) : false,
          }))

    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
              {stepNumber}
            </span>
            Select Proxy Location / Country
          </Label>
          {checking && (
            <span className="text-xs text-[#245BDB] dark:text-[#00E5FF] animate-pulse font-bold flex items-center gap-1.5">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Checking stock...
            </span>
          )}
          {!checking && country && available === true && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              <CheckCircle className="h-3 w-3" />
              In Stock ({stockCount} Available)
            </span>
          )}
          {!checking && country && available === false && (
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">
              <AlertCircle className="h-3 w-3" />
              Out of Stock (0 Available)
            </span>
          )}
        </div>

        {displayLocations.length === 0 && !locationsLoading ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs sm:text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>No active locations configured for this category yet.</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Please switch to another category or contact support to request this region.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <Select value={country} onValueChange={(val) => setCountry(val)}>
              <SelectTrigger className="w-full h-11 bg-white dark:bg-black border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-blue-500/20">
                <SelectValue placeholder="Choose a proxy location / country..." />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-black border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-xl max-h-72">
                {displayLocations.map((loc) => (
                  <SelectItem
                    key={loc.country}
                    value={loc.country}
                    className="text-xs sm:text-sm font-semibold py-2.5 focus:bg-slate-100 dark:focus:bg-zinc-900 focus:text-slate-900 dark:focus:text-white cursor-pointer"
                  >
                    <div className="flex items-center justify-between w-full gap-4">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" />
                        <span className="font-bold">{loc.country}</span>
                      </div>
                      {loc.inStock ? (
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                          ✓ {loc.stockCount} Available
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 px-2 py-0.5 rounded-full bg-slate-500/10 shrink-0">
                          Out of Stock
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {available === false && country && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  No active {currentCat.name} proxies currently available in <strong>{country}</strong>. Please select another location with in-stock inventory above.
                </span>
              </div>
            )}

            {available === true && country && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                <CheckCircle className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>
                  Verified <strong>{stockCount}</strong> active {currentCat.name} {stockCount === 1 ? "proxy" : "proxies"} ready for instant automated delivery in <strong>{country}</strong>.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Helper: Detailed Proxy Package Overview Card for Checkout Step
  const renderSelectedPackageOverviewCard = () => {
    if (!selectedPkg) return null

    const isGb = selectedPkg.unitType === "gb"
    const totalAmount = selectedPkg.amount + (selectedPkg.bonusAmount || 0)
    const displayQty = isGb
      ? `${totalAmount} GB High-Speed Data`
      : selectedPkg.category === "fb_marketplace"
      ? selectedPkg.displayQuantity || `${selectedPkg.amount} IP`
      : `${totalAmount.toLocaleString()} Dedicated Residential IPs`

    const rateText =
      selectedPkg.unitPriceLabel ||
      `$${selectedPkg.unitPriceUsd < 0.1 ? selectedPkg.unitPriceUsd.toFixed(3) : selectedPkg.unitPriceUsd.toFixed(2)} per ${
        isGb ? "GB" : "IP"
      }`

    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#0D0F16] p-4 sm:p-5 space-y-4 shadow-sm">
        {/* Header with Title and Change Button */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: currentCat.color }}
              />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">
                {currentCat.name}
              </span>
              {selectedPkg.isPopular && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" />
                  Most Popular
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              {selectedPkg.displayQuantity || selectedPkg.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {displayQty} · {rateText}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => {
              setPurchaseStep("package")
              try {
                window.scrollTo({ top: 0, behavior: "smooth" })
              } catch {}
            }}
            className="text-xs font-bold border-slate-200 dark:border-[#262934] bg-white dark:bg-[#12151F] text-[#245BDB] dark:text-[#00E5FF] hover:bg-slate-50 dark:hover:bg-zinc-900 px-3 h-8 rounded-xl shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3 mr-1.5" />
            Change Plan
          </Button>
        </div>

        {/* Highlighted Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#121520] border border-slate-200 dark:border-[#1C202F]">
            <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">
              {isGb ? "Allocated Bandwidth" : "Allocated IPs"}
            </span>
            <span className="font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
              {isGb ? `${totalAmount} GB` : `${totalAmount.toLocaleString()} IPs`}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#121520] border border-slate-200 dark:border-[#1C202F]">
            <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">
              Unit Rate
            </span>
            <span className="font-bold text-[#00E5FF] mt-0.5 block truncate">
              {rateText}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-slate-50 dark:bg-[#121520] border border-slate-200 dark:border-[#1C202F]">
            <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">
              Validity
            </span>
            <span className="font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
              {selectedPkg.validityDays ? `${selectedPkg.validityDays} Days` : "180 Days"}
            </span>
          </div>
        </div>

        {/* Special Offer / Extra Bonus Banner if present */}
        {selectedPkg.extraBonusLabel &&
          selectedPkg.extraBonusLabel !== "-" &&
          selectedPkg.extraBonusLabel !== "--" && (
            <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs text-amber-300">
              <span className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                Extra Bonus Included
              </span>
              <span className="font-black text-amber-400">
                {selectedPkg.extraBonusLabel.toLowerCase().includes("free")
                  ? selectedPkg.extraBonusLabel
                  : `Free ${selectedPkg.extraBonusLabel}`}
              </span>
            </div>
          )}

        {/* Feature Checkpoints */}
        <div className="pt-2 border-t border-slate-100 dark:border-[#1C202F] space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Package Features &amp; SLA
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>HTTP / HTTPS / SOCKS5 Protocols</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Avg. 99.5% Connection Success Rate</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Instant Automated Provisioning</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Dedicated High-Speed ASN Pools</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Helper 3: Payment Method Selector (Step 3)
  const renderPaymentMethodSelector = () => (
    <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
      <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
        <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">3</span>
        Select Payment Method
      </Label>

      <RadioGroup
        value={paymentMethod}
        onValueChange={(v) => {
          const method = v as "mpesa" | "balance"
          setManualOverride(method)
          setPaymentMethod(method)
        }}
        className="grid grid-cols-2 gap-2 sm:gap-2.5 w-full"
      >
        {/* Option 1: M-Pesa */}
        <div className="min-w-0">
          <RadioGroupItem value="mpesa" id="mpesa" className="peer sr-only" />
          <Label
            htmlFor="mpesa"
            onClick={() => {
              setManualOverride("mpesa")
              setPaymentMethod("mpesa")
            }}
            className="flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-3 sm:p-3.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-[#245BDB]/20 peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full select-none min-w-0"
          >
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center mb-1.5 shrink-0">
              <Smartphone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate max-w-full">
              M-Pesa STK
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate max-w-full">
              Instant Mobile Push
            </span>
          </Label>
        </div>

        {/* Option 2: Proxy Wallet */}
        <div
          className="min-w-0"
          onClick={() => {
            if (!hasEnoughBalance && totalPrice > 0) {
              toast({
                title: "Insufficient Wallet Balance",
                description: `Your balance is KES ${balance.toLocaleString()}, but this order requires KES ${totalPrice.toLocaleString()}. Please top up your wallet or pay directly with M-Pesa.`,
                variant: "destructive",
              })
            }
          }}
        >
          <RadioGroupItem
            value="balance"
            id="balance"
            className="peer sr-only"
            disabled={!hasEnoughBalance && totalPrice > 0}
          />
          <Label
            htmlFor="balance"
            onClick={() => {
              if (hasEnoughBalance) {
                setManualOverride("balance")
                setPaymentMethod("balance")
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-3 sm:p-3.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-[#245BDB]/20 peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full select-none min-w-0 ${!hasEnoughBalance && totalPrice > 0 ? "opacity-50 cursor-not-allowed" : ""
              }`}
          >
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-blue-500/15 text-[#245BDB] dark:text-[#2E90FA] flex items-center justify-center mb-1.5 shrink-0">
              <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate max-w-full">
              Proxy Wallet
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5 truncate max-w-full">
              {balanceLoading ? (
                <span className="inline-block h-3 w-12 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
              ) : (
                <>KES ${balance.toLocaleString()} {!hasEnoughBalance && totalPrice > 0 ? "(Low)" : ""}</>
              )}
            </span>
          </Label>
        </div>
      </RadioGroup>

      {/* Smart payment hint / status */}
      {!hasEnoughBalance && totalPrice > 0 && paymentMethod === "mpesa" && (
        <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
          M-Pesa auto-selected: your wallet balance (KES {balance.toLocaleString()}) is less than the order total (KES {totalPrice.toLocaleString()}).
        </p>
      )}
      {hasEnoughBalance && totalPrice > 0 && paymentMethod === "balance" && (
        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-1">
          Wallet balance auto-selected (KES {balance.toLocaleString()} available). You can switch to M-Pesa anytime if you prefer to preserve your balance.
        </p>
      )}
      {hasEnoughBalance && totalPrice > 0 && paymentMethod === "mpesa" && (
        <p className="text-[11px] text-blue-600 dark:text-[#2E90FA] font-medium pt-1">
          Paying via M-Pesa. You can switch to Proxy Wallet anytime to use your available balance (KES {balance.toLocaleString()}).
        </p>
      )}
    </div>
  )

  // Helper 4: Order Breakdown Card
  const renderOrderBreakdownCard = () => (
    <>
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black overflow-hidden shadow-sm">
        {/* Header with Balance */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#22252C] bg-slate-50/70 dark:bg-black flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Wallet Balance
            </p>
            <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
              {balanceLoading ? (
                <span className="inline-block h-6 w-20 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-md" />
              ) : (
                `KES ${balance.toLocaleString()}`
              )}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => router.push("/topup")}
            className="text-xs font-bold border-slate-200 dark:border-[#262934] bg-white dark:bg-black text-[#245BDB] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-zinc-900 px-3 h-8 rounded-xl cursor-pointer"
          >
            Top Up
          </Button>
        </div>

        {/* Itemized Order Details */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-[#245BDB]" />
            Order Breakdown
          </h3>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
              <span className="text-slate-500 dark:text-[#8E95A2]">Category:</span>
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: currentCat.color }} />
                {currentCat.name}
              </span>
            </div>

            {isPackageMode ? (
              <>
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Selected Plan:</span>
                  <span className="font-black text-slate-900 dark:text-white">
                    {selectedPkg?.displayQuantity || selectedPkg?.title}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Proxy Location:</span>
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {country ? (
                      <>
                        <Globe className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" />
                        <span>{country}</span>
                        {available === true && (
                          <span className="text-[10px] text-emerald-400 font-bold ml-1">✓ In Stock</span>
                        )}
                        {available === false && (
                          <span className="text-[10px] text-rose-400 font-bold ml-1">✕ Out of Stock</span>
                        )}
                      </>
                    ) : (
                      <span className="text-amber-400 text-xs font-semibold">Not Selected</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">
                    {selectedPkg?.unitType === "gb"
                      ? "Bandwidth / Data:"
                      : selectedPkg?.category === "fb_marketplace"
                      ? "Access Duration:"
                      : "IP Quantity:"}
                  </span>
                  <span className="font-bold text-white">
                    {selectedPkg
                      ? selectedPkg.unitType === "gb"
                        ? `${selectedPkg.amount + (selectedPkg.bonusAmount || 0)} GB Data`
                        : selectedPkg.category === "fb_marketplace"
                        ? selectedPkg.displayQuantity
                        : `${(selectedPkg.amount + (selectedPkg.bonusAmount || 0)).toLocaleString()} Dedicated IPs`
                      : "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Rate:</span>
                  <span className="font-bold text-white">
                    {selectedPkg?.unitPriceLabel ||
                      `$${selectedPkg?.unitPriceUsd?.toFixed(2)} per ${
                        selectedPkg?.unitType === "gb" ? "GB" : "IP"
                      }`}
                  </span>
                </div>

                {selectedPkg?.specialOffer && (
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                    <span className="text-amber-500 font-bold">Special Offer:</span>
                    <span className="font-black text-amber-400 text-[11px] truncate max-w-[180px]">
                      {selectedPkg.specialOffer}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Package Price:</span>
                  <span className="font-black text-[#00E5FF] text-sm">
                    ${selectedPkg?.totalUsd?.toFixed(2)} USD
                  </span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Delivery:</span>
                  <span className="font-bold text-emerald-500 dark:text-emerald-400">
                    Instant Automated
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Proxy Location:</span>
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {country ? (
                      <>
                        <Globe className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" />
                        <span>{country}</span>
                        {available === true && (
                          <span className="text-[10px] text-emerald-400 font-bold ml-1">✓ In Stock</span>
                        )}
                        {available === false && (
                          <span className="text-[10px] text-rose-400 font-bold ml-1">✕ Out of Stock</span>
                        )}
                      </>
                    ) : (
                      <span className="text-amber-400 text-xs font-semibold">Not Selected</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Quantity:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    1 Dedicated IP
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Duration:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {currentCat.defaultDuration}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Unit Price:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    KES {unitPrice.toLocaleString()} / IP
                  </span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Est. USD:</span>
                  <span className="font-medium text-slate-500 dark:text-[#8E95A2]">
                    ${(totalPrice / kesToUsdRate).toFixed(2)} USD
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Big Price Display */}
          <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#12151F] border border-slate-200 dark:border-[#1E2433] flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase">
                Total Due
              </p>
              <div className="flex items-baseline gap-2">
                <p className="text-xl sm:text-2xl font-black text-[#245BDB] dark:text-[#2E90FA] tracking-tight">
                  KES {totalPrice.toLocaleString()}
                </p>
                {isPackageMode && selectedPkg && (
                  <span className="text-sm font-black text-[#00E5FF] drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">
                    (${selectedPkg.totalUsd.toFixed(2)})
                  </span>
                )}
              </div>
            </div>
            <div className="text-right text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 fill-current text-[#00E5FF]" />
              Instant Delivery
            </div>
          </div>

          {/* Checkout Action Button */}
          {paymentStatus !== "success" && (
            paymentMethod === "mpesa" ? (
              <Button
                type="button"
                onClick={() => {
                  if (!country) {
                    setError("Please select a proxy location / country first")
                    return
                  }
                  if (available === false) {
                    setError(`No active ${currentCat.name} proxies currently available in ${country}. Please select another location.`)
                    return
                  }
                  if (isPackageMode && !selectedPkg) {
                    setError("Please select a package first")
                    return
                  }
                  setError("")
                  setIsMpesaModalOpen(true)
                }}
                className="w-full h-11 bg-[#245BDB] hover:bg-[#1D74F2] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 cursor-pointer"
                disabled={
                  loading ||
                  !country ||
                  available === false ||
                  (isPackageMode && !selectedPkg)
                }
              >
                <MpesaWhiteIcon />
                <span>
                  {!country
                    ? "Select Location to Proceed"
                    : available === false
                    ? `Out of Stock in ${country}`
                    : `Pay KES ${totalPrice.toLocaleString()} via M-Pesa`}
                </span>
              </Button>
            ) : (
              <Button
                type="submit"
                className="w-full h-11 bg-[#245BDB] hover:bg-[#1D74F2] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 cursor-pointer"
                disabled={
                  loading ||
                  !country ||
                  available === false ||
                  (isPackageMode && !selectedPkg) ||
                  !hasEnoughBalance
                }
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <>
                    <Wallet className="h-4 w-4" />
                    <span>
                      {!country
                        ? "Select Location to Proceed"
                        : available === false
                        ? `Out of Stock in ${country}`
                        : !hasEnoughBalance
                        ? "Insufficient Balance (Top Up)"
                        : `Pay KES ${totalPrice.toLocaleString()} from Wallet`}
                    </span>
                  </>
                )}
              </Button>
            )
          )}
        </div>
      </div>

      {/* Guarantee Badges Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>Instant automated provisioning after payment</span>
        </div>
        <div className="flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>Dedicated SOCKS5 &amp; HTTP/HTTPS credentials</span>
        </div>
        <div className="flex items-center gap-2.5">
          <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>99.9% uptime SLA with active claim replacement</span>
        </div>
      </div>
    </>
  )

  if (isPackageMode) {
    return (
      <form onSubmit={handleSubmit} className="w-full space-y-5">
        {error && (
          <div className="rounded-xl bg-red-500/10 p-3.5 text-xs sm:text-sm font-semibold text-red-600 dark:text-red-300 flex items-center gap-2.5 border border-red-500/30">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {paymentStatus === "pending" && (
          <div className="rounded-2xl bg-blue-500/10 p-5 text-center border border-blue-500/30 space-y-2">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#245BDB] dark:text-[#2E90FA]" />
            <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Check your phone for M-Pesa prompt
            </p>
            <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
              Enter your secure PIN to complete authorization for KES {totalPrice.toLocaleString()}
            </p>
          </div>
        )}

        {paymentStatus === "success" && (
          <div className="rounded-2xl bg-emerald-500/10 p-5 text-center border border-emerald-500/30 space-y-2">
            <CheckCircle className="mx-auto h-8 w-8 text-emerald-500 dark:text-emerald-400 animate-bounce" />
            <p className="font-bold text-sm sm:text-base text-emerald-600 dark:text-emerald-400">
              Payment Successful!
            </p>
            <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
              Allocating your proxy package credentials now... Redirecting to dashboard.
            </p>
          </div>
        )}

        {purchaseStep === "package" ? (
          /* STEP 1 & 2: SELECT CATEGORY & SELECT PACKAGE */
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* STEP 1: SELECT CATEGORY */}
            {renderCategorySelector()}

            {/* STEP 2: FULL-WIDTH MATRIX FOR RESIDENTIAL (IPS), STATIC ISP (GBS) & FB */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">2</span>
                  {category === "residential"
                    ? "Select Premium Residential IP Package"
                    : category === "static_isp"
                    ? "Select Static ISP Bandwidth Package"
                    : "Select Facebook Marketplace Plan"}
                </Label>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Instant Delivery Available
                </span>
              </div>

              <ProxyPackageMatrix
                category={category as "residential" | "static_isp" | "fb_marketplace"}
                packages={activeCategoryPackages}
                selectedPackageId={selectedPkg?.packageId || null}
                onSelectPackage={(pkg) => {
                  setSelectedPackageId(pkg.packageId)
                  setPurchaseStep("checkout")
                  try {
                    window.scrollTo({ top: 0, behavior: "smooth" })
                  } catch {}
                }}
                kesToUsdRate={kesToUsdRate}
              />
            </div>
          </div>
        ) : (
          /* STEP 2 / NEXT STEP: CHOOSE PAYMENT METHOD & PROXY ORDER DETAILS */
          <div className="max-w-6xl mx-auto space-y-5 animate-in fade-in duration-150">
            {/* Back Button & Selected Package Summary Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#0D1017] border border-slate-200 dark:border-[#1E2433] shadow-xs">
              <button
                type="button"
                onClick={() => {
                  setPurchaseStep("package")
                  try {
                    window.scrollTo({ top: 0, behavior: "smooth" })
                  } catch {}
                }}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#245BDB] dark:text-[#00E5FF] hover:underline cursor-pointer transition-all self-start"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>← Back to Packages / Change Plan</span>
              </button>

              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="text-slate-500 dark:text-slate-400">Step 2 of 2:</span>
                <span className="font-bold px-2.5 py-1 rounded-lg bg-[#245BDB]/15 border border-[#245BDB]/30 text-[#00E5FF] flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: currentCat.color }} />
                  {currentCat.name} — {selectedPkg?.displayQuantity || selectedPkg?.title} (${selectedPkg?.totalUsd?.toFixed(2)} USD)
                </span>
              </div>
            </div>

            {/* Next step: Balanced 2-Column Grid for Desktop and Mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              {/* Left Column: Selected Proxy Package Details, Location, and Payment Method */}
              <div className="lg:col-span-7 xl:col-span-7 space-y-4">
                {renderSelectedPackageOverviewCard()}
                {renderCountrySelector("2")}
                {renderPaymentMethodSelector()}
              </div>

              {/* Right Column: Wallet Balance & Order Breakdown with Pay Button (sticky on desktop) */}
              <div className="lg:col-span-5 xl:col-span-5 space-y-4 lg:sticky lg:top-20">
                {renderOrderBreakdownCard()}
              </div>
            </div>
          </div>
        )}

        {/* M-Pesa Checkout Modal */}
        <MpesaCheckoutModal
          isOpen={isMpesaModalOpen}
          onClose={() => setIsMpesaModalOpen(false)}
          category={category}
          categoryName={currentCat.name}
          categoryColor={currentCat.color}
          country={country}
          packageId={selectedPkg?.packageId}
          packageName={selectedPkg?.title}
          unitLabel={
            selectedPkg
              ? `${(selectedPkg.amount + (selectedPkg.bonusAmount || 0)).toLocaleString()} ${selectedPkg.unitType === "gb" ? "GB Data" : "Residential IPs"
              }`
              : undefined
          }
          totalPrice={totalPrice}
          duration={
            selectedPkg?.category === "fb_marketplace"
              ? selectedPkg.validityDays === 1
                ? "24 Hours (Daily)"
                : `${selectedPkg.validityDays} Days`
              : selectedPkg?.validityDays
              ? `${selectedPkg.validityDays} Days`
              : currentCat.defaultDuration
          }
        />
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      {/* Responsive 2-Column Desktop Grid for FB Marketplace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 sm:space-y-5">
          {error && (
            <div className="rounded-xl bg-red-500/10 p-3.5 text-xs sm:text-sm font-semibold text-red-600 dark:text-red-300 flex items-center gap-2.5 border border-red-500/30">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {paymentStatus === "pending" && (
            <div className="rounded-2xl bg-blue-500/10 p-5 text-center border border-blue-500/30 space-y-2">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#245BDB] dark:text-[#2E90FA]" />
              <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Check your phone for M-Pesa prompt
              </p>
              <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
                Enter your secure PIN to complete authorization for KES {totalPrice.toLocaleString()}
              </p>
            </div>
          )}

          {paymentStatus === "success" && (
            <div className="rounded-2xl bg-emerald-500/10 p-5 text-center border border-emerald-500/30 space-y-2">
              <CheckCircle className="mx-auto h-8 w-8 text-emerald-500 dark:text-emerald-400 animate-bounce" />
              <p className="font-bold text-sm sm:text-base text-emerald-600 dark:text-emerald-400">
                Payment Successful!
              </p>
              <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
                Allocating your proxy IP credentials now... Redirecting to dashboard.
              </p>
            </div>
          )}

          {/* STEP 1: SELECT PROXY CATEGORY */}
          {renderCategorySelector()}

          {/* STEP 2: SELECT COUNTRY / REGION */}
          {renderCountrySelector()}

          {/* STEP 3: SELECT PAYMENT METHOD */}
          {renderPaymentMethodSelector()}
        </div>

        {/* Right Column: Order Summary & Instant Checkout Card */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
          {renderOrderBreakdownCard()}
        </div>
      </div>

      {/* M-Pesa Checkout Modal */}
      <MpesaCheckoutModal
        isOpen={isMpesaModalOpen}
        onClose={() => setIsMpesaModalOpen(false)}
        category={category}
        categoryName={currentCat.name}
        categoryColor={currentCat.color}
        country={country}
        totalPrice={totalPrice}
        duration={currentCat.defaultDuration}
      />
    </form>
  )
}
