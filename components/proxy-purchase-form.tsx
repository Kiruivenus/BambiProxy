"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Loader2,
  CheckCircle,
  AlertCircle,
  Wallet,
  Smartphone,
  Globe,
  Server,
  ShoppingBag,
  Copy,
  Check,
  Coins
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
  <svg viewBox="0 0 100 100" className="h-5 w-5 flex-shrink-0 animate-pulse-slow" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent"/>
    <path d="M20 70V30L42 54L64 30V70" stroke="white" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="82" cy="50" r="10" fill="white"/>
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
  const [category, setCategory] = useState<ProxyCategory>(initialCategory)
  const [country, setCountry] = useState(initialCountry)
  const [quantity, setQuantity] = useState<number>(1)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "balance" | "ltc">("mpesa")
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [stockCount, setStockCount] = useState<number>(0)
  const [, setAvailableProxy] = useState<AvailableProxy | null>(null)
  const [error, setError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "success" | "failed">("idle")
  const [balance, setBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)
  const [copiedLtc, setCopiedLtc] = useState(false)
  const [excludeUsed, setExcludeUsed] = useState(true)

  // Filter pricing options strictly by the active category (separate pricing & inventory)
  const filteredPricing = pricing.filter((p) => {
    if (category === "static_isp") return p.category === "static_isp"
    if (category === "fb_marketplace") return p.category === "fb_marketplace"
    return !p.category || p.category === "residential"
  })

  // Selected pricing item
  const selectedPricing = filteredPricing.find((p) => p.country === country) || null
  const unitPrice = selectedPricing ? selectedPricing.daily : 0
  const totalPrice = unitPrice * quantity
  const hasEnoughBalance = balance >= totalPrice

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

  const handleCopyLtc = () => {
    if (ltcAddress) {
      navigator.clipboard.writeText(ltcAddress)
      setCopiedLtc(true)
      setTimeout(() => setCopiedLtc(false), 2000)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    setPaymentStatus("idle")

    if (paymentMethod === "ltc") {
      router.push("/topup?method=ltc")
      setLoading(false)
      return
    }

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

      // Poll for payment status
      let attempts = 0
      const maxAttempts = 35 // 70 seconds

      const pollInterval = setInterval(async () => {
        attempts++

        if (attempts >= maxAttempts) {
          clearInterval(pollInterval)
          setPaymentStatus("failed")
          setError("Payment timed out. If money was deducted, our automated webhook will credit your proxies shortly.")
          setLoading(false)
          return
        }

        try {
          const statusRes = await fetch(
            `/api/palpluss/query-status?checkoutRequestId=${stkData.checkoutRequestId}&type=proxy`,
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

  if (pricing.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500 mb-2.5 opacity-70" />
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
          No proxy inventory currently listed. Please check back shortly.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto bg-white dark:bg-[#141519] rounded-2xl shadow-sm border border-slate-200 dark:border-[#22252C] overflow-hidden text-slate-900 dark:text-white transition-colors">
      {/* Wallet Balance Header */}
      <div className="bg-white dark:bg-[#111318] p-4 sm:p-5 border-b border-slate-200 dark:border-[#22252C] flex justify-between items-center">
        <div>
          <p className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
            WALLET BALANCE
          </p>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
            {balanceLoading ? (
              <span className="inline-block h-6 w-24 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-md" />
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
          className="text-xs font-bold border-slate-200 dark:border-[#262934] bg-white dark:bg-[#141519] text-[#245BDB] dark:text-blue-400 hover:bg-slate-50 dark:hover:text-white dark:hover:bg-[#181A20] px-3.5 h-8 sm:h-9 rounded-xl cursor-pointer"
        >
          Top Up Funds
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-6 flex flex-col gap-5">
        {error && (
          <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-600 dark:text-red-300 flex items-center gap-2 border border-red-500/30">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {paymentStatus === "pending" && (
          <div className="rounded-xl bg-blue-500/10 p-4 text-center border border-blue-500/30 space-y-1.5">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#245BDB] dark:text-[#1677FF]" />
            <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Check your phone for M-Pesa prompt</p>
            <p className="text-[11px] text-slate-600 dark:text-[#9CA3AF]">Enter your secure PIN to authorize payment</p>
          </div>
        )}

        {paymentStatus === "success" && (
          <div className="rounded-xl bg-emerald-500/10 p-4 text-center border border-emerald-500/30 space-y-1.5">
            <CheckCircle className="mx-auto h-7 w-7 text-emerald-500 dark:text-emerald-400 animate-bounce" />
            <p className="font-bold text-xs sm:text-sm text-emerald-600 dark:text-emerald-400">Payment Successful!</p>
            <p className="text-[11px] text-slate-600 dark:text-[#9CA3AF]">Allocating your proxy IP credentials now...</p>
          </div>
        )}

        {paymentStatus !== "success" && (
          <>
            {/* Category Selector Tabs */}
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                1. Select Proxy Product
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
                <button
                  type="button"
                  onClick={() => setCategory("fb_marketplace")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    category === "fb_marketplace"
                      ? "bg-[#245BDB] text-white shadow-sm"
                      : "text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                  <span>FB Marketplace</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCategory("residential")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    category === "residential"
                      ? "bg-[#16A34A] text-white shadow-sm"
                      : "text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span>Premium Residential</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCategory("static_isp")}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    category === "static_isp"
                      ? "bg-[#D97706] text-white shadow-sm"
                      : "text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Server className="h-3.5 w-3.5 shrink-0" />
                  <span>Static ISP</span>
                </button>
              </div>
            </div>

            {/* Region Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
                  2. Select Country / Region
                </Label>
                {checking && (
                  <span className="text-[10px] text-[#245BDB] dark:text-blue-400 animate-pulse font-medium">Checking live inventory...</span>
                )}
                {!checking && available === true && (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                    {stockCount} in stock
                  </span>
                )}
                {!checking && available === false && (
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Sold out</span>
                )}
              </div>

              {filteredPricing.length === 0 ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                  No countries or pricing configured for this category yet. Choose another category above or check back once stock is added.
                </div>
              ) : (
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger className="w-full h-9 sm:h-10 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500/20">
                    <SelectValue placeholder="Choose a country..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] text-slate-900 dark:text-white rounded-xl">
                    {filteredPricing.map((p) => (
                      <SelectItem
                        key={`${p.category || "residential"}-${p.countryCode || p.country}`}
                        value={p.country}
                        className="text-xs font-semibold py-2 focus:bg-slate-100 dark:focus:bg-[#181A20] focus:text-slate-900 dark:focus:text-white cursor-pointer"
                      >
                        {p.country} — KES {p.daily.toLocaleString()} ({category === "static_isp" ? `${p.durationDays || 30} days` : `${p.durationDays || 1} day${(p.durationDays || 1) > 1 ? "s" : ""}`})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Quantity Selector */}
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                3. Quantity of Proxies
              </Label>
              <div className="flex items-center gap-2">
                {[1, 2, 5, 10].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setQuantity(qty)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      quantity === qty
                        ? "bg-[#245BDB] border-[#245BDB] text-white shadow-sm"
                        : "bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    {qty} {qty === 1 ? "IP" : "IPs"}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 6: Exclude Used Proxies Filter */}
            <label
              htmlFor="excludeUsed"
              className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] p-3 cursor-pointer select-none hover:border-[#245BDB]/40 transition-colors"
            >
              <input
                id="excludeUsed"
                type="checkbox"
                checked={excludeUsed}
                onChange={(e) => setExcludeUsed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 dark:border-[#262934] accent-[#245BDB] cursor-pointer"
              />
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Exclude Used Proxies
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[#9CA3AF] block leading-snug">
                  Avoid repurchasing proxy IPs you have previously used or reported issues with.
                </span>
              </div>
            </label>

            {/* Order Summary Box */}
            {selectedPricing && (
              <div className="rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Unit Price:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">KES {unitPrice.toLocaleString()} / proxy</span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Quantity:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{quantity}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Est. USD Equivalent:</span>
                  <span className="text-slate-500 dark:text-[#8E95A2]">${(totalPrice / kesToUsdRate).toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-200 dark:border-[#22252C] pt-2 flex items-center justify-between font-bold">
                  <span className="text-slate-800 dark:text-slate-200">Total Price:</span>
                  <span className="text-sm sm:text-base text-[#245BDB] dark:text-blue-400">KES {totalPrice.toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                4. Select Payment Method
              </Label>
              <RadioGroup
                value={paymentMethod}
                onValueChange={(v) => setPaymentMethod(v as "mpesa" | "balance" | "ltc")}
                className="grid grid-cols-3 gap-2"
              >
                <div>
                  <RadioGroupItem value="mpesa" id="mpesa" className="peer sr-only" />
                  <Label
                    htmlFor="mpesa"
                    className="flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] p-2.5 hover:bg-slate-50 dark:hover:bg-[#181A20] peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full"
                  >
                    <Smartphone className="mb-1 h-3.5 w-3.5 text-[#245BDB]" />
                    <span className="text-[11px] font-bold">M-Pesa STK</span>
                  </Label>
                </div>

                <div>
                  <RadioGroupItem
                    value="balance"
                    id="balance"
                    className="peer sr-only"
                    disabled={!hasEnoughBalance && totalPrice > 0}
                  />
                  <Label
                    htmlFor="balance"
                    className={`flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] p-2.5 hover:bg-slate-50 dark:hover:bg-[#181A20] peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full ${
                      !hasEnoughBalance && totalPrice > 0 ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    <Wallet className="mb-1 h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                    <span className="text-[11px] font-bold">Wallet</span>
                    {!hasEnoughBalance && totalPrice > 0 && (
                      <span className="text-[9px] text-red-500 dark:text-red-400 font-semibold mt-0.5">Low funds</span>
                    )}
                  </Label>
                </div>

                <div>
                  <RadioGroupItem value="ltc" id="ltc" className="peer sr-only" />
                  <Label
                    htmlFor="ltc"
                    className="flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] p-2.5 hover:bg-slate-50 dark:hover:bg-[#181A20] peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full"
                  >
                    <Coins className="mb-1 h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                    <span className="text-[11px] font-bold">Litecoin</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* M-Pesa Phone Input */}
            {paymentMethod === "mpesa" && (
              <div className="space-y-1.5 animate-in fade-in">
                <Label htmlFor="phone" className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                  M-Pesa Phone Number
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="0712345678 or 254712345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  className="h-9 sm:h-10 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-semibold rounded-xl"
                />
                <p className="text-[10px] text-slate-500 dark:text-[#8E95A2]">
                  A Safaricom STK prompt will appear on your phone asking for your PIN.
                </p>
              </div>
            )}

            {/* Litecoin Info */}
            {paymentMethod === "ltc" && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#111318] border border-amber-500/30 space-y-2 text-xs animate-in fade-in">
                <p className="font-bold text-amber-600 dark:text-amber-400 text-xs">Litecoin (LTC) Payment:</p>
                <p className="text-slate-600 dark:text-slate-300 text-[11px]">
                  Clicking proceed will take you to the secure crypto top-up portal where you can deposit LTC to your wallet or submit transaction hashes.
                </p>
                {ltcAddress && (
                  <div className="flex items-center gap-2 p-2 rounded bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#22252C]">
                    <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300 truncate flex-1">{ltcAddress}</span>
                    <button
                      type="button"
                      onClick={handleCopyLtc}
                      className="p-1 text-slate-500 dark:text-[#8E95A2] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title="Copy LTC Address"
                    >
                      {copiedLtc ? <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Submit Button */}
        {paymentStatus !== "success" && (
          <Button
            type="submit"
            className="w-full h-9 sm:h-10 bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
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
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                <span>Processing Order...</span>
              </>
            ) : paymentMethod === "balance" ? (
              <>
                <Wallet className="h-3.5 w-3.5" />
                <span>Pay KES {totalPrice.toLocaleString()} from Wallet</span>
              </>
            ) : paymentMethod === "ltc" ? (
              <>
                <Coins className="h-3.5 w-3.5" />
                <span>Proceed to Crypto Checkout</span>
              </>
            ) : (
              <>
                <MpesaWhiteIcon />
                <span>Pay KES {totalPrice.toLocaleString()} via M-Pesa</span>
              </>
            )}
          </Button>
        )}
      </form>
    </div>
  )
}
