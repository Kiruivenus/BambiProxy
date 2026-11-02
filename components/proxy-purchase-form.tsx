"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/components/ui/use-toast"
import {
  Loader2,
  CheckCircle,
  AlertCircle,
  Wallet,
  Smartphone,
  Globe,
  Server,
  ShoppingBag,
  ShieldCheck,
  Receipt,
  Zap,
  ArrowRight,
  RefreshCw,
  Plus,
  Minus
} from "lucide-react"
import type { ProxyCategory } from "@/lib/types"

export interface PricingItem {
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
  userId?: string
  initialCategory?: ProxyCategory
  initialCountry?: string
  ltcAddress?: string
  kesToUsdRate?: number
}

const MpesaWhiteIcon = () => (
  <svg viewBox="0 0 100 100" className="h-4 w-4 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent"/>
    <path d="M20 70V30L42 54L64 30V70" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="82" cy="50" r="10" fill="currentColor"/>
  </svg>
)

export function ProxyPurchaseForm({
  pricing,
  userId,
  initialCategory = "residential",
  initialCountry = "",
  ltcAddress = "",
  kesToUsdRate = 130,
}: ProxyPurchaseFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [category, setCategory] = useState<ProxyCategory>(initialCategory)
  const [country, setCountry] = useState(initialCountry)
  const [quantity, setQuantity] = useState<number>(1)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "balance">("mpesa")
  const [manualOverride, setManualOverride] = useState<"mpesa" | "balance" | null>(null)
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [stockCount, setStockCount] = useState<number>(0)
  const [, setAvailableProxy] = useState<AvailableProxy | null>(null)
  const [error, setError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "success" | "failed">("idle")
  const [balance, setBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)
  const [excludeUsed, setExcludeUsed] = useState(true)

  // Filter pricing options strictly by the active category
  const filteredPricing = pricing.filter((p) => {
    if (category === "static_isp") return p.category === "static_isp"
    if (category === "fb_marketplace") return p.category === "fb_marketplace"
    return !p.category || p.category === "residential"
  })

  // Selected pricing item
  const selectedPricing = filteredPricing.find((p) => p.country === country) || null
  const unitPrice = selectedPricing ? selectedPricing.daily : 0
  const totalPrice = unitPrice * quantity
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

  // Reset country when category changes if country isn't in new category
  useEffect(() => {
    if (country) {
      const match = filteredPricing.find((p) => p.country === country)
      if (!match && filteredPricing.length > 0) {
        setCountry(filteredPricing[0].country)
      } else if (!match) {
        setCountry("")
      }
    } else if (filteredPricing.length > 0) {
      setCountry(filteredPricing[0].country)
    }
  }, [category, pricing])

  useEffect(() => {
    fetchBalance()
  }, [])

  useEffect(() => {
    if (country) {
      checkAvailability()
    } else {
      setAvailable(null)
      setStockCount(0)
      setAvailableProxy(null)
    }
  }, [country, category, excludeUsed])

  const fetchBalance = async () => {
    try {
      const res = await fetch("/api/user/balance")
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
    setChecking(true)
    try {
      const url = new URL("/api/proxies/available", window.location.origin)
      url.searchParams.set("country", country)
      url.searchParams.set("category", category)
      url.searchParams.set("excludeUsed", String(excludeUsed))
      if (userId) {
        url.searchParams.set("userId", userId)
      }
      const res = await fetch(url.toString())
      const data = await res.json()
      setAvailable(data.available)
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
    setLoading(true)
    setPaymentStatus("idle")

    let formattedPhone = ""
    if (paymentMethod === "mpesa") {
      const cleanPhone = phoneNumber.replace(/\D/g, "")
      if (!cleanPhone.match(/^(254|0)?[17]\d{8}$/)) {
        setError("Please enter a valid M-Pesa phone number (e.g. 0712345678 or 254712345678)")
        setLoading(false)
        return
      }

      formattedPhone = cleanPhone.startsWith("254")
        ? cleanPhone
        : cleanPhone.startsWith("0")
          ? `254${cleanPhone.slice(1)}`
          : `254${cleanPhone}`
    }

    try {
      const orderRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          category,
          quantity,
          duration: category === "static_isp" ? "term" : "daily",
          phoneNumber: formattedPhone,
          paymentMethod,
          excludeUsed,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        setError(orderData.error || "Failed to create order")
        setLoading(false)
        return
      }

      // If paid with wallet balance, redirect immediately
      if (orderData.paid) {
        setPaymentStatus("success")
        setTimeout(() => {
          window.location.href = `/dashboard?section=${category}`
        }, 1500)
        return
      }

      // Initiate STK Push for M-Pesa
      setPaymentStatus("pending")
      const stkRes = await fetch("/api/palpluss/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.order.id }),
      })

      const stkData = await stkRes.json()

      if (!stkRes.ok) {
        setError(stkData.error || "Failed to initiate payment")
        setPaymentStatus("failed")
        setLoading(false)
        return
      }

      // Poll payment status
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(
            `/api/palpluss/query-status?checkoutRequestId=${stkData.checkoutRequestId}`,
            { cache: "no-store" }
          )
          const statusData = await statusRes.json()

          if (statusData.status === "paid" || statusData.status === "completed") {
            clearInterval(pollInterval)
            setPaymentStatus("success")
            setTimeout(() => {
              window.location.href = `/dashboard?section=${category}`
            }, 2000)
          } else if (statusData.status === "failed") {
            clearInterval(pollInterval)
            setPaymentStatus("failed")
            setError(statusData.error || "Payment was rejected or cancelled.")
            setLoading(false)
          }
        } catch {
          // Continue polling
        }
      }, 2000)
    } catch {
      setError("An unexpected network error occurred")
      setPaymentStatus("failed")
      setLoading(false)
    }
  }

  const categoryDetails = {
    fb_marketplace: {
      name: "Facebook Marketplace Proxies",
      tag: "Social & Marketplace",
      color: "#2E90FA",
      bgColor: "bg-blue-500/10 text-blue-600 dark:text-[#2E90FA] border-blue-500/30",
      activeRing: "border-[#2E90FA] ring-2 ring-[#2E90FA]/30 bg-blue-50/50 dark:bg-black",
      icon: ShoppingBag,
      defaultDuration: "24 Hours (Daily)",
    },
    residential: {
      name: "Premium Residential Proxies",
      tag: "Clean Residential Pool",
      color: "#16A34A",
      bgColor: "bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] border-emerald-500/30",
      activeRing: "border-[#16A34A] ring-2 ring-[#16A34A]/30 bg-emerald-50/50 dark:bg-black",
      icon: Globe,
      defaultDuration: "24 Hours (Daily)",
    },
    static_isp: {
      name: "Static Residential / ISP Proxies",
      tag: "Dedicated 30-Day IP",
      color: "#D97706",
      bgColor: "bg-amber-500/10 text-amber-600 dark:text-[#F59E0B] border-amber-500/30",
      activeRing: "border-[#D97706] ring-2 ring-[#D97706]/30 bg-amber-50/50 dark:bg-black",
      icon: Server,
      defaultDuration: "30 Days (Dedicated)",
    },
  }

  const currentCat = categoryDetails[category]

  if (pricing.length === 0) {
    return (
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500 mb-2.5 opacity-70" />
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
          No proxy inventory currently listed. Please check back shortly.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      {/* Responsive 2-Column Desktop Grid / 1-Column Mobile Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Configuration Controls (lg: 7 cols, xl: 8 cols) */}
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Option 1: Facebook Marketplace */}
              <button
                type="button"
                onClick={() => setCategory("fb_marketplace")}
                className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
                  category === "fb_marketplace"
                    ? categoryDetails.fb_marketplace.activeRing
                    : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-[#2E90FA] flex items-center justify-center shrink-0">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-500/10 text-[#2E90FA]">
                    Social
                  </span>
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    FB Marketplace
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5">
                    Residential for Facebook
                  </p>
                </div>
              </button>

              {/* Option 2: Premium Residential */}
              <button
                type="button"
                onClick={() => setCategory("residential")}
                className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
                  category === "residential"
                    ? categoryDetails.residential.activeRing
                    : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                    <Globe className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-[#16A34A] dark:text-[#4ADE80]">
                    Clean IP
                  </span>
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Residential Proxies
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5">
                    Rotating residential pool
                  </p>
                </div>
              </button>

              {/* Option 3: Static ISP */}
              <button
                type="button"
                onClick={() => setCategory("static_isp")}
                className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
                  category === "static_isp"
                    ? categoryDetails.static_isp.activeRing
                    : "bg-slate-50/70 dark:bg-black border-slate-200 dark:border-[#22252C] hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-[#D97706] dark:text-[#F59E0B] flex items-center justify-center shrink-0">
                    <Server className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-[#D97706] dark:text-[#F59E0B]">
                    30-Day
                  </span>
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Static ISP Proxies
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-[#8E95A2] mt-0.5">
                    Dedicated ISP datacenter
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* STEP 2: SELECT COUNTRY / REGION */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">2</span>
                Select Country / Region
              </Label>
              {checking && (
                <span className="text-xs text-[#245BDB] dark:text-blue-400 animate-pulse font-medium flex items-center gap-1.5">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Checking inventory...
                </span>
              )}
              {!checking && available === true && (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                  {stockCount} in stock
                </span>
              )}
              {!checking && available === false && (
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  Sold out
                </span>
              )}
            </div>

            {filteredPricing.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs sm:text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>No active stock currently listed for this category.</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Choose another category above to view live inventory, or click below to switch to our popular Residential proxies:
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCategory("residential")}
                  className="h-8 text-xs font-bold border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
                >
                  Switch to Premium Residential Proxies &rarr;
                </Button>
              </div>
            ) : (
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="w-full h-11 bg-white dark:bg-black border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-blue-500/20">
                  <SelectValue placeholder="Choose a country / region..." />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-xl max-h-72">
                  {filteredPricing.map((p) => (
                    <SelectItem
                      key={`${p.category || "residential"}-${p.countryCode || p.country}`}
                      value={p.country}
                      className="text-xs sm:text-sm font-semibold py-2.5 focus:bg-slate-100 dark:focus:bg-zinc-900 focus:text-slate-900 dark:focus:text-white cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full gap-4">
                        <span className="font-bold">{p.country}</span>
                        <span className="text-slate-500 dark:text-slate-400 text-xs">
                          KES {p.daily.toLocaleString()} ({category === "static_isp" ? `${p.durationDays || 30} days` : `${p.durationDays || 1} day${(p.durationDays || 1) > 1 ? "s" : ""}`})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* STEP 3: QUANTITY SELECTOR */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">3</span>
                Quantity of Proxies
              </Label>
              <span className="text-xs font-bold text-[#245BDB] dark:text-[#2E90FA]">
                {quantity} {quantity === 1 ? "Dedicated IP" : "Dedicated IPs"}
              </span>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5">
              {[1, 2, 5, 10].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQuantity(qty)}
                  className={`flex-1 min-w-[70px] h-10 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                    quantity === qty
                      ? "bg-[#245BDB] border-[#245BDB] text-white shadow-sm"
                      : "bg-white dark:bg-black border-slate-200 dark:border-[#262934] text-slate-700 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  {qty} {qty === 1 ? "IP" : "IPs"}
                </button>
              ))}

              {/* Custom Quantity Stepper */}
              <div className="flex items-center border border-slate-200 dark:border-[#262934] rounded-xl bg-slate-50 dark:bg-black h-10 px-1 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-900 transition-colors"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-12 text-center text-xs font-bold text-slate-900 dark:text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-900 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* STEP 4: EXCLUDE USED PROXIES TOGGLE */}
          <label
            htmlFor="excludeUsed"
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 cursor-pointer select-none hover:border-[#245BDB]/50 transition-colors"
          >
            <input
              id="excludeUsed"
              type="checkbox"
              checked={excludeUsed}
              onChange={(e) => setExcludeUsed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-[#262934] accent-[#245BDB] cursor-pointer"
            />
            <div className="space-y-0.5 flex-1">
              <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Exclude Previously Used Proxies
              </span>
              <span className="text-xs text-slate-500 dark:text-[#9CA3AF] block leading-relaxed">
                Guarantees you will never receive an IP that you previously purchased, claimed, or reported issues with.
              </span>
            </div>
          </label>

          {/* STEP 4: SELECT PAYMENT METHOD */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-5 space-y-3">
            <Label className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <span className="flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">4</span>
              Select Payment Method
            </Label>

            <RadioGroup
              value={paymentMethod}
              onValueChange={(v) => {
                const method = v as "mpesa" | "balance"
                setManualOverride(method)
                setPaymentMethod(method)
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {/* Option 1: M-Pesa */}
              <div>
                <RadioGroupItem value="mpesa" id="mpesa" className="peer sr-only" />
                <Label
                  htmlFor="mpesa"
                  onClick={() => {
                    setManualOverride("mpesa")
                    setPaymentMethod("mpesa")
                  }}
                  className="flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-3.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-[#245BDB]/20 peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full select-none"
                >
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center mb-1.5">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">M-Pesa STK</span>
                  <span className="text-[10px] text-slate-500 dark:text-[#8E95A2] mt-0.5">Instant Mobile Push</span>
                </Label>
              </div>

              {/* Option 2: Proxy Wallet */}
              <div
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
                  className={`flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-3.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-[#245BDB]/20 peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full select-none ${
                    !hasEnoughBalance && totalPrice > 0 ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-[#245BDB] dark:text-[#2E90FA] flex items-center justify-center mb-1.5">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Proxy Wallet</span>
                  <span className="text-[10px] text-slate-500 dark:text-[#8E95A2] mt-0.5">
                    {balanceLoading ? (
                      <span className="inline-block h-3 w-12 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
                    ) : (
                      <>KES {balance.toLocaleString()} {!hasEnoughBalance && totalPrice > 0 ? "(Insufficient)" : ""}</>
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

            {/* M-Pesa Input */}
            {paymentMethod === "mpesa" && (
              <div className="space-y-1.5 pt-2 animate-in fade-in">
                <Label htmlFor="phone" className="text-xs font-bold text-slate-700 dark:text-zinc-300 block">
                  Safaricom Phone Number
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="0712 345 678 or 254712345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  className="h-11 bg-white dark:bg-black border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-sm font-semibold rounded-xl"
                />
                <p className="text-[11px] text-slate-500 dark:text-[#8E95A2]">
                  A Safaricom STK prompt will appear on this handset asking for your M-Pesa PIN.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Summary & Instant Checkout Card (lg: 5 cols, xl: 4 cols) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
          {/* Main Summary Card */}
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

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Region / Country:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {country || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-[#22252C]">
                  <span className="text-slate-500 dark:text-[#8E95A2]">Quantity:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {quantity} {quantity === 1 ? "Dedicated IP" : "Dedicated IPs"}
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
              </div>

              {/* Big Price Display */}
              <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#22252C] flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase">
                    Total Due
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-[#245BDB] dark:text-[#2E90FA] tracking-tight">
                    KES {totalPrice.toLocaleString()}
                  </p>
                </div>
                <div className="text-right text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 fill-current" />
                  Instant Delivery
                </div>
              </div>

              {/* Checkout Action Button */}
              {paymentStatus !== "success" && (
                <Button
                  type="submit"
                  className="w-full h-11 bg-[#245BDB] hover:bg-[#1D74F2] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 cursor-pointer"
                  disabled={
                    loading ||
                    !country ||
                    available === false ||
                    (paymentMethod === "mpesa" && !phoneNumber) ||
                    (paymentMethod === "balance" && !hasEnoughBalance)
                  }
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>Processing Order...</span>
                    </>
                  ) : paymentMethod === "balance" ? (
                    <>
                      <Wallet className="h-4 w-4" />
                      <span>Pay KES {totalPrice.toLocaleString()} from Wallet</span>
                    </>
                  ) : (
                    <>
                      <MpesaWhiteIcon />
                      <span>Pay KES {totalPrice.toLocaleString()} via M-Pesa</span>
                    </>
                  )}
                </Button>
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
        </div>
      </div>
    </form>
  )
}
