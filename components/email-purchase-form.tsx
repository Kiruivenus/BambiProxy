"use client"

import React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Loader2, AlertCircle, CheckCircle, Wallet, Smartphone, Mail } from "lucide-react"

interface EmailDomain {
  _id: string
  domain: string
  type: "gmail" | "rayproxy"
  server?: string
}

interface EmailPricing {
  domainId: string
  pricePerEmail: number
}

const MpesaWhiteIcon = () => (
  <svg viewBox="0 0 100 100" className="h-5 w-5 flex-shrink-0 animate-pulse-slow" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent"/>
    <path d="M20 70V30L42 54L64 30V70" stroke="white" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="82" cy="50" r="10" fill="white"/>
  </svg>
)

export function EmailPurchaseForm() {
  const router = useRouter()
  const [domains, setDomains] = useState<EmailDomain[]>([])
  const [pricing, setPricing] = useState<Map<string, EmailPricing>>(new Map())
  const [availableEmails, setAvailableEmails] = useState<Map<string, number>>(new Map())
  const [selectedDomain, setSelectedDomain] = useState<string>("")
  const [quantity, setQuantity] = useState<string>("1")
  const [balance, setBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "balance">("mpesa")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [availabilityError, setAvailabilityError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "success" | "failed">("idle")

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 60000)
    const handleFocus = () => fetchData()
    window.addEventListener("focus", handleFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  const fetchData = async () => {
    if (typeof document !== "undefined" && document.hidden) return
    try {
      const [domainsRes, pricingRes, balanceRes, availableRes] = await Promise.all([
        fetch("/api/emails/domains", { cache: "no-store" }),
        fetch("/api/emails/pricing", { cache: "no-store" }),
        fetch("/api/user/balance", { cache: "no-store" }),
        fetch("/api/emails/available", { cache: "no-store" }),
      ])

      if (domainsRes.ok) {
        const data = await domainsRes.json()
        setDomains(data.domains || [])
      }

      if (pricingRes.ok) {
        const data = await pricingRes.json()
        const pricingMap = new Map<string, EmailPricing>(
          (data.pricing || []).map((p: EmailPricing) => [p.domainId, p] as [string, EmailPricing])
        )
        setPricing(pricingMap)
      }

      if (balanceRes.ok) {
        const data = await balanceRes.json()
        setBalance(data.balance || 0)
      } else {
        setBalance(0)
      }

      if (availableRes.ok) {
        const data = await availableRes.json()
        const availableMap = new Map<string, number>(
          (data.available || []).map((item: { domainId: string; count: number }) => [item.domainId, item.count] as [string, number])
        )
        setAvailableEmails(availableMap)
      }
    } catch (err) {
      console.error("Failed to fetch data:", err)
      setError("Failed to load email domains")
    } finally {
      setLoading(false)
      setBalanceLoading(false)
    }
  }

  const selectedPricing = selectedDomain ? pricing.get(selectedDomain) : null
  const availableCount = selectedDomain ? (availableEmails.get(selectedDomain) || 0) : 0
  const totalPrice = selectedPricing
    ? selectedPricing.pricePerEmail * parseInt(quantity || "1")
    : 0
  
  const hasEnoughBalance = balance >= totalPrice

  const handleQuantityChange = (value: string) => {
    setQuantity(value)
    setAvailabilityError("")

    const qty = parseInt(value)
    const available = availableEmails.get(selectedDomain) || 0

    if (qty > available) {
      setAvailabilityError(
        `Only ${available} email${available === 1 ? "" : "s"} available for this domain`
      )
    }
  }

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setAvailabilityError("")
    setSubmitting(true)
    setPaymentStatus("idle")

    if (!selectedDomain) {
      setError("Please select an email domain")
      setSubmitting(false)
      return
    }

    const qty = parseInt(quantity)
    if (!quantity || qty < 1) {
      setError("Please enter a valid quantity")
      setSubmitting(false)
      return
    }

    if (qty > availableCount) {
      setAvailabilityError(`Only ${availableCount} email${availableCount === 1 ? "" : "s"} available`)
      setSubmitting(false)
      return
    }

    let formattedPhone = ""
    if (paymentMethod === "mpesa") {
      if (!phoneNumber) {
        setError("Please enter your phone number for M-Pesa payment")
        setSubmitting(false)
        return
      }
      
      // Validate phone number (Kenyan format)
      const cleanPhone = phoneNumber.replace(/\D/g, "")
      if (!cleanPhone.match(/^(254|0)?[17]\d{8}$/)) {
        setError("Please enter a valid M-Pesa phone number")
        setSubmitting(false)
        return
      }

      formattedPhone = cleanPhone.startsWith("254")
        ? cleanPhone
        : cleanPhone.startsWith("0")
          ? `254${cleanPhone.slice(1)}`
          : `254${cleanPhone}`
    }

    try {
      const res = await fetch("/api/email-orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domainId: selectedDomain,
          quantity: parseInt(quantity),
          paymentMethod,
          phoneNumber: formattedPhone,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Failed to create order")
        setSubmitting(false)
        return
      }

      // If paid with balance, redirect immediately
      if (data.paid) {
        setPaymentStatus("success")
        setTimeout(() => {
          window.location.href = "/dashboard?tab=emails"
        }, 1500)
        return
      }

      // Initiate STK Push for M-Pesa
      setPaymentStatus("pending")
      const stkRes = await fetch("/api/palpluss/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: data.orderId, type: "email" }),
      })

      const stkData = await stkRes.json()

      if (!stkRes.ok) {
        setError(stkData.error || "Failed to initiate payment")
        setPaymentStatus("failed")
        setSubmitting(false)
        return
      }

      // Poll for payment status
      let attempts = 0
      const maxAttempts = 30 // 60 seconds

      const pollInterval = setInterval(async () => {
        attempts++

        if (attempts >= maxAttempts) {
          clearInterval(pollInterval)
          setPaymentStatus("failed")
          setError("Payment timeout. Please try again.")
          setSubmitting(false)
          return
        }

        try {
          const statusRes = await fetch(`/api/palpluss/query-status?checkoutRequestId=${stkData.checkoutRequestId}&type=email`, { cache: "no-store" })
          const statusData = await statusRes.json()

          if (statusData.status === "paid" || statusData.status === "completed") {
            clearInterval(pollInterval)
            setPaymentStatus("success")
            setTimeout(() => {
              window.location.href = "/dashboard?tab=emails"
            }, 2000)
          } else if (statusData.status === "failed") {
            clearInterval(pollInterval)
            setPaymentStatus("failed")
            setError(statusData.error || "Payment failed. Please try again.")
            setSubmitting(false)
          }
        } catch {
          // Continue polling
        }
      }, 2000)
    } catch {
      setError("Something went wrong")
      setPaymentStatus("failed")
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl shadow-sm p-10 flex justify-center animate-in fade-in duration-500">
        <Loader2 className="h-7 w-7 animate-spin text-[#245BDB]" />
      </div>
    )
  }

  if (domains.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl shadow-sm p-10 text-center animate-in fade-in duration-500">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500 mb-2.5 opacity-70" />
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
          No email domains available at the moment. Please check back later.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto bg-white dark:bg-black rounded-2xl shadow-sm border border-slate-200 dark:border-[#22252C] overflow-hidden animate-in fade-in duration-500">
      {/* Wallet Row (Header of the card) */}
      <div className="bg-white dark:bg-black p-4 sm:p-5 rounded-t-2xl border-b border-slate-200 dark:border-[#22252C] flex justify-between items-center">
        <div>
          <p className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
            WALLET BALANCE
          </p>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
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
          className="text-xs font-bold border-slate-200 dark:border-[#262934] bg-white dark:bg-black text-[#245BDB] dark:text-blue-400 hover:bg-slate-50 dark:hover:text-white dark:hover:bg-zinc-900 px-3.5 h-8 sm:h-9 rounded-xl cursor-pointer"
        >
          Top Up Funds
        </Button>
      </div>

      <form onSubmit={handlePurchase} className="p-4 sm:p-6 flex flex-col gap-5 bg-white dark:bg-black rounded-b-2xl">
        {error && (
          <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-600 dark:text-red-300 flex items-center gap-2 border border-red-500/30 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {paymentStatus === "pending" && (
          <div className="rounded-xl bg-blue-500/10 p-4 text-center border border-blue-500/30 space-y-1.5 animate-in fade-in">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#245BDB] dark:text-[#1677FF]" />
            <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Check your phone for M-Pesa prompt</p>
            <p className="text-[11px] text-slate-600 dark:text-[#9CA3AF]">Enter your secure PIN to complete this payment</p>
          </div>
        )}

        {paymentStatus === "success" && (
          <div className="rounded-xl bg-emerald-500/10 p-4 text-center border border-emerald-500/30 space-y-1.5 animate-in fade-in">
            <CheckCircle className="mx-auto h-7 w-7 text-emerald-500 dark:text-emerald-400 animate-bounce" />
            <p className="font-bold text-xs sm:text-sm text-emerald-600 dark:text-emerald-400">Payment Successful!</p>
            <p className="text-[11px] text-slate-600 dark:text-[#9CA3AF]">Redirecting secure session to your dashboard...</p>
          </div>
        )}

        {paymentStatus !== "success" && (
          <>
            {/* Domain Selector */}
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                SELECT DOMAIN
              </Label>
              <Select value={selectedDomain} onValueChange={setSelectedDomain}>
                <SelectTrigger className="w-full h-9 sm:h-10 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 flex items-center justify-between text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 cursor-pointer">
                  <SelectValue placeholder="Choose an email domain..." />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-xl shadow-md">
                  {domains.map((domain) => {
                    const available = availableEmails.get(domain._id) || 0
                    return (
                      <SelectItem 
                        key={domain._id} 
                        value={domain._id}
                        className="text-xs font-semibold py-2 focus:bg-slate-100 dark:focus:bg-zinc-900 focus:text-slate-900 dark:focus:text-white cursor-pointer"
                      >
                        {domain.domain} ({domain.type === "gmail" ? "Gmail" : "Bambi Proxy SMTP"}) — {available} available
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            {selectedPricing && (
              <>
                <div className="rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-3.5 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
                      QUANTITY
                    </Label>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2]">
                      Available: <span className="text-[#245BDB] dark:text-[#3B82F6]">{availableCount}</span>
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2.5">
                    <Input
                      type="number"
                      min="1"
                      max={availableCount}
                      value={quantity}
                      onChange={(e) => handleQuantityChange(e.target.value)}
                      placeholder="Qty"
                      className="h-9 sm:h-10 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] text-xs font-semibold rounded-xl text-slate-900 dark:text-white w-full max-w-[100px]"
                    />
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-[#8E95A2]">
                      × KES {selectedPricing.pricePerEmail}/email
                    </div>
                  </div>
                  
                  {availabilityError && (
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-red-600 dark:text-red-400">
                      <AlertCircle className="h-3 w-3" /> {availabilityError}
                    </p>
                  )}

                  <div className="border-t border-slate-200 dark:border-[#22252C] pt-2 flex justify-between items-center text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    <span>Total Price</span>
                    <span className="text-sm font-black text-[#245BDB] dark:text-blue-400">KES {totalPrice.toLocaleString()}</span>
                  </div>
                </div>

                {/* Payment Method Selection */}
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider block">
                    Payment Method
                  </Label>
                  <RadioGroup
                    value={paymentMethod}
                    onValueChange={(v) => setPaymentMethod(v as "mpesa" | "balance")}
                    className="grid grid-cols-2 gap-2"
                  >
                    <div>
                      <RadioGroupItem
                        value="balance"
                        id="balance"
                        className="peer sr-only"
                        disabled={!hasEnoughBalance && totalPrice > 0}
                      />
                      <Label
                        htmlFor="balance"
                        className={`flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full ${
                          !hasEnoughBalance && totalPrice > 0 ? "cursor-not-allowed opacity-50" : ""
                        }`}
                      >
                        <Wallet className="mb-1 h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                        <span className="text-[11px] font-bold">Wallet Balance</span>
                        {!hasEnoughBalance && totalPrice > 0 && (
                          <span className="text-[9px] font-bold text-red-500 dark:text-red-400 mt-0.5">
                            Insufficient
                          </span>
                        )}
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem value="mpesa" id="mpesa" className="peer sr-only" />
                      <Label
                        htmlFor="mpesa"
                        className="flex cursor-pointer flex-col items-center justify-between rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-2.5 hover:bg-slate-50 dark:hover:bg-zinc-900 peer-data-[state=checked]:border-[#245BDB] peer-data-[state=checked]:bg-blue-500/10 peer-data-[state=checked]:text-slate-900 dark:peer-data-[state=checked]:text-white text-slate-600 dark:text-slate-300 transition-all text-center h-full"
                      >
                        <Smartphone className="mb-1 h-4 w-4 text-[#245BDB]" />
                        <span className="text-[11px] font-bold">M-Pesa</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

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
                      className="h-9 sm:h-10 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] text-xs font-semibold rounded-xl text-slate-900 dark:text-white"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-[#8E95A2]">
                      You will receive an STK push prompt on your mobile phone
                    </p>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {paymentStatus !== "success" && (
          <Button
            type="submit"
            className="w-full h-9 sm:h-10 bg-[#00A859] hover:bg-[#008f4c] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            disabled={
              submitting ||
              !selectedDomain ||
              !quantity ||
              !!availabilityError ||
              (paymentMethod === "mpesa" && !phoneNumber) ||
              (paymentMethod === "balance" && !hasEnoughBalance)
            }
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-white" />
                Processing...
              </>
            ) : paymentMethod === "balance" ? (
              <>
                <Wallet className="h-4 w-4" />
                <span>Pay KES {totalPrice.toLocaleString()} from Balance</span>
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
