"use client"

import { useState, useEffect, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Globe,
  Receipt,
  Zap,
  ArrowRight,
  RefreshCw,
} from "lucide-react"
import type { ProxyCategory } from "@/lib/types"

interface MpesaCheckoutModalProps {
  isOpen: boolean
  onClose: () => void
  category: ProxyCategory
  categoryName: string
  categoryColor: string
  country: string
  totalPrice: number
  duration: string
  packageId?: string
  packageName?: string
  unitLabel?: string
}

const MpesaWhiteIcon = () => (
  <svg viewBox="0 0 100 100" className="h-4 w-4 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent" />
    <path
      d="M20 70V30L42 54L64 30V70"
      stroke="currentColor"
      strokeWidth="10"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="82" cy="50" r="10" fill="currentColor" />
  </svg>
)

export function MpesaCheckoutModal({
  isOpen,
  onClose,
  category,
  categoryName,
  categoryColor,
  country,
  totalPrice,
  duration,
  packageId,
  packageName,
  unitLabel,
}: MpesaCheckoutModalProps) {
  const [phoneNumber, setPhoneNumber] = useState("")
  const [error, setError] = useState("")
  const [status, setStatus] = useState<"idle" | "submitting" | "pending_pin" | "success" | "failed">("idle")
  const [statusMessage, setStatusMessage] = useState("")
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Clear interval on unmount or close
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
    }
  }, [])

  // Reset modal when reopened
  useEffect(() => {
    if (isOpen) {
      setError("")
      setStatus("idle")
      setStatusMessage("")
    } else {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
    }
  }, [isOpen])

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const cleanPhone = phoneNumber.replace(/\D/g, "")
    if (!cleanPhone.match(/^(254|0)?[17]\d{8}$/)) {
      setError("Please enter a valid Safaricom phone number (e.g. 0712345678 or 254712345678)")
      return
    }

    const formattedPhone = cleanPhone.startsWith("254")
      ? cleanPhone
      : cleanPhone.startsWith("0")
        ? `254${cleanPhone.slice(1)}`
        : `254${cleanPhone}`

    setStatus("submitting")

    try {
      // Step 1: Create Order
      const orderRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: country || packageName,
          category,
          packageId: packageId || undefined,
          quantity: 1,
          duration: category === "static_isp" ? "term" : "daily",
          phoneNumber: formattedPhone,
          paymentMethod: "mpesa",
          excludeUsed: true,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        setError(orderData.error || "Failed to create order")
        setStatus("failed")
        return
      }

      // Step 2: Initiate Palpluss STK Push
      setStatus("pending_pin")
      const stkRes = await fetch("/api/palpluss/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.order.id }),
      })

      const stkData = await stkRes.json()

      if (!stkRes.ok) {
        setError(stkData.error || "Failed to initiate M-Pesa payment prompt")
        setStatus("failed")
        return
      }

      // Step 3: Poll status every 2 seconds
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await fetch(
            `/api/palpluss/query-status?checkoutRequestId=${stkData.checkoutRequestId}`,
            { cache: "no-store" }
          )
          const statusResult = await statusRes.json()

          if (statusResult.status === "paid" || statusResult.status === "completed") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setStatus("success")
            setStatusMessage("Payment received and verified! Provisioning your proxy endpoint now...")
            setTimeout(() => {
              window.location.href = `/dashboard?section=${category}`
            }, 1800)
          } else if (statusResult.status === "failed") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setStatus("failed")
            setError(statusResult.error || "M-Pesa payment was cancelled or timed out.")
          }
        } catch {
          // Continue polling
        }
      }, 2000)
    } catch {
      setError("An unexpected network error occurred while connecting to M-Pesa.")
      setStatus("failed")
    }
  }

  const handleClose = () => {
    if (status === "pending_pin") {
      // Prevent closing accidentally during active STK push authorization
      if (!confirm("Your M-Pesa STK prompt is currently active. Are you sure you want to exit?")) {
        return
      }
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => (!open ? handleClose() : null)}>
      <DialogContent className="max-w-md w-full bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-2xl p-5 sm:p-6 shadow-2xl text-slate-900 dark:text-white">
        <DialogHeader className="space-y-1.5 text-left">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Pay with M-Pesa STK
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-[#8E95A2]">
                Instant automated checkout to your handset
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Order Summary Snapshot */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22252C] bg-slate-50/70 dark:bg-zinc-950 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-[#8E95A2]">Proxy Category:</span>
            <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: categoryColor }} />
              {categoryName}
            </span>
          </div>

          {packageName && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-[#8E95A2]">Selected Package:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {packageName}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-[#8E95A2]">Location / Country:</span>
            <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              {country || "Global"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-[#8E95A2]">Allocation &amp; Duration:</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {unitLabel ? `${unitLabel} • ${duration}` : `1 Dedicated IP • ${duration}`}
            </span>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-[#22252C] flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Amount to Pay:
            </span>
            <span className="text-lg font-black text-emerald-600 dark:text-[#4ADE80]">
              KES {totalPrice.toLocaleString()}
            </span>
          </div>
        </div>

        {/* SUCCESS STATE */}
        {status === "success" && (
          <div className="py-6 px-4 text-center space-y-3 animate-in fade-in zoom-in-95">
            <div className="h-14 w-14 mx-auto rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 animate-bounce" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              Payment Successful!
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] max-w-xs mx-auto leading-relaxed">
              {statusMessage || "Your proxy has been provisioned. Redirecting you to the dashboard..."}
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-[#245BDB] dark:text-[#2E90FA] font-bold pt-1">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Opening your dashboard...</span>
            </div>
          </div>
        )}

        {/* PENDING PIN STATE */}
        {status === "pending_pin" && (
          <div className="py-5 px-3 text-center space-y-3.5 animate-in fade-in">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-blue-500/15 text-[#245BDB] dark:text-[#2E90FA] flex items-center justify-center relative shadow-sm">
              <Smartphone className="h-7 w-7 animate-pulse" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
            </div>

            <div>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Check Your Phone
              </h4>
              <p className="text-xs text-slate-600 dark:text-[#9CA3AF] mt-1 max-w-xs mx-auto leading-relaxed">
                An M-Pesa PIN prompt has been sent to{" "}
                <span className="font-bold text-slate-900 dark:text-white">{phoneNumber}</span>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-600 dark:text-[#2E90FA] font-semibold flex items-center justify-center gap-2 max-w-xs mx-auto">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>Waiting for M-Pesa PIN authorization...</span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-[#8E95A2]">
              Do not close this window. Your proxy will automatically appear upon completion.
            </p>
          </div>
        )}

        {/* IDLE / SUBMITTING / FAILED FORM */}
        {status !== "success" && status !== "pending_pin" && (
          <form onSubmit={handlePay} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-600 dark:text-red-300 flex items-center gap-2 border border-red-500/30">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="mpesa-modal-phone" className="text-xs font-bold text-slate-700 dark:text-zinc-300 block">
                Safaricom Phone Number
              </Label>
              <div className="relative">
                <Input
                  id="mpesa-modal-phone"
                  type="tel"
                  placeholder="0712 345 678 or 254712345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  autoFocus
                  required
                  disabled={status === "submitting"}
                  className="h-11 bg-white dark:bg-black border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-sm font-semibold rounded-xl pl-3 pr-10 focus:ring-2 focus:ring-blue-500/20"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Smartphone className="h-4 w-4" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#8E95A2]">
                A Safaricom STK prompt will appear on this handset asking for your M-Pesa PIN.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={status === "submitting"}
                className="flex-1 h-11 border-slate-200 dark:border-[#262934] bg-white dark:bg-black text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl font-bold text-xs cursor-pointer"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={status === "submitting" || !phoneNumber}
                className="flex-2 h-11 bg-[#245BDB] hover:bg-[#1D74F2] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer"
              >
                {status === "submitting" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Initiating STK Push...</span>
                  </>
                ) : (
                  <>
                    <MpesaWhiteIcon />
                    <span>Pay KES {totalPrice.toLocaleString()}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

