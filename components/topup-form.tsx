"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, CheckCircle, Wallet, AlertCircle, Smartphone, Coins, Copy, Check, RefreshCw } from "lucide-react"

interface TopUpFormProps {
  currentBalance: number
}

const quickAmounts = [200, 500, 1000, 2500]

const MpesaWhiteIcon = () => (
  <svg viewBox="0 0 100 100" className="h-5 w-5 flex-shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="transparent" />
    <path d="M20 70V30L42 54L64 30V70" stroke="white" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="82" cy="50" r="10" fill="white" />
  </svg>
)

export function TopUpForm({ currentBalance }: TopUpFormProps) {
  const [method, setMethod] = useState<"mpesa" | "ltc">("mpesa")
  const [amount, setAmount] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [ltcAmountSent, setLtcAmountSent] = useState("")
  const [ltcTxId, setLtcTxId] = useState("")
  const [ltcAddress, setLtcAddress] = useState("")
  const [kesToUsdRate, setKesToUsdRate] = useState(130)
  const [copiedLtc, setCopiedLtc] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "success" | "ltc_submitted" | "failed">("idle")
  const [checkingStatusManually, setCheckingStatusManually] = useState(false)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const activePollUrlRef = useRef<string | null>(null)
  const pollAttemptsRef = useRef(0)

  // Clear interval on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      if (params.get("method") === "ltc") {
        setMethod("ltc")
      }
    }

    fetch("/api/ltc/submit")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setLtcAddress(data.ltcAddress || "")
          if (data.kesToUsdRate) setKesToUsdRate(data.kesToUsdRate)
        }
      })
      .catch(() => {})
  }, [])

  const handleQuickAmount = (value: number) => {
    setAmount(value.toString())
  }

  const handleCopyAddress = () => {
    if (ltcAddress) {
      navigator.clipboard.writeText(ltcAddress)
      setCopiedLtc(true)
      setTimeout(() => setCopiedLtc(false), 2000)
    }
  }

  const handleMpesaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    setPaymentStatus("idle")

    const numAmount = Number.parseInt(amount)
    if (isNaN(numAmount) || numAmount < 1) {
      setError("Minimum top-up amount is KES 1")
      setLoading(false)
      return
    }

    const cleanPhone = phoneNumber.replace(/\D/g, "")
    if (!cleanPhone.match(/^(254|0)?[17]\d{8}$/)) {
      setError("Please enter a valid M-Pesa phone number (e.g. 0712345678)")
      setLoading(false)
      return
    }

    const formattedPhone = cleanPhone.startsWith("254")
      ? cleanPhone
      : cleanPhone.startsWith("0")
        ? `254${cleanPhone.slice(1)}`
        : `254${cleanPhone}`

    try {
      const topUpRes = await fetch("/api/topup/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numAmount, phoneNumber: formattedPhone }),
      })

      const topUpData = await topUpRes.json()

      if (!topUpRes.ok) {
        setError(topUpData.error || "Failed to create top-up")
        setLoading(false)
        return
      }

      setPaymentStatus("pending")
      const stkRes = await fetch("/api/palpluss/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topUpId: topUpData.topUp.id }),
      })

      const stkData = await stkRes.json()

      if (!stkRes.ok) {
        setError(stkData.error || "Failed to initiate payment")
        setPaymentStatus("failed")
        setLoading(false)
        return
      }

      // Build query-status URL with all possible identifiers
      const pollParams = new URLSearchParams()
      if (stkData.checkoutRequestId) pollParams.set("checkoutRequestId", stkData.checkoutRequestId)
      if (stkData.transactionId) pollParams.set("transactionId", stkData.transactionId)
      if (stkData.reference) pollParams.set("reference", stkData.reference)
      const topUpId = topUpData.topUp?.id || topUpData.topUp?._id
      if (topUpId) pollParams.set("topUpId", String(topUpId))
      pollParams.set("type", "topup")

      const pollUrl = `/api/palpluss/query-status?${pollParams.toString()}`
      activePollUrlRef.current = pollUrl
      pollAttemptsRef.current = 0

      const checkPaymentOnce = async (): Promise<boolean> => {
        try {
          const statusRes = await fetch(pollUrl, { cache: "no-store" })
          const statusData = await statusRes.json()

          const isPaid =
            statusData.status === "completed" ||
            statusData.status === "paid" ||
            statusData.status === "SUCCESS" ||
            statusData.status === "COMPLETED" ||
            statusData.success === true

          const isFailed =
            statusData.status === "failed" ||
            statusData.status === "FAILED" ||
            statusData.status === "cancelled" ||
            statusData.status === "CANCELLED"

          if (isPaid) {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setPaymentStatus("success")
            setLoading(false)
            setTimeout(() => {
              window.location.reload()
            }, 1800)
            return true
          }

          if (isFailed) {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setPaymentStatus("failed")
            setError(statusData.error || statusData.message || "Payment failed or was cancelled. Please try again.")
            setLoading(false)
            return true
          }
        } catch {
          // Continue polling
        }
        return false
      }

      pollIntervalRef.current = setInterval(async () => {
        pollAttemptsRef.current += 1
        if (pollAttemptsRef.current >= 60) {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
          setPaymentStatus("failed")
          setError("Payment authorization timed out. If money was deducted, click 'Verify Now' below or refresh in a moment.")
          setLoading(false)
          return
        }

        await checkPaymentOnce()
      }, 2000)
    } catch {
      setError("Something went wrong")
      setPaymentStatus("failed")
      setLoading(false)
    }
  }

  const checkStatusNow = async () => {
    if (!activePollUrlRef.current || checkingStatusManually) return
    setCheckingStatusManually(true)
    try {
      const res = await fetch(activePollUrlRef.current, { cache: "no-store" })
      const statusData = await res.json()

      const isPaid =
        statusData.status === "completed" ||
        statusData.status === "paid" ||
        statusData.status === "SUCCESS" ||
        statusData.status === "COMPLETED" ||
        statusData.success === true

      const isFailed =
        statusData.status === "failed" ||
        statusData.status === "FAILED" ||
        statusData.status === "cancelled" ||
        statusData.status === "CANCELLED"

      if (isPaid) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current)
          pollIntervalRef.current = null
        }
        setPaymentStatus("success")
        setLoading(false)
        setTimeout(() => {
          window.location.reload()
        }, 1800)
      } else if (isFailed) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current)
          pollIntervalRef.current = null
        }
        setPaymentStatus("failed")
        setError(statusData.error || statusData.message || "Payment was cancelled or failed.")
        setLoading(false)
      }
    } catch {
      // Ignored
    } finally {
      setCheckingStatusManually(false)
    }
  }

  const handleLtcSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    const numAmount = Number.parseInt(amount)
    if (isNaN(numAmount) || numAmount < 100) {
      setError("Minimum Litecoin deposit equivalent is KES 100")
      setLoading(false)
      return
    }

    if (!ltcTxId.trim() || ltcTxId.trim().length < 16) {
      setError("Please enter your valid Litecoin Transaction Hash (TxID)")
      setLoading(false)
      return
    }

    try {
      const res = await fetch("/api/ltc/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountKes: numAmount,
          amountLtc: Number(ltcAmountSent) || 0,
          customerTxId: ltcTxId.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to submit Litecoin deposit")
        setLoading(false)
        return
      }

      setPaymentStatus("ltc_submitted")
      setAmount("")
      setLtcAmountSent("")
      setLtcTxId("")
    } catch {
      setError("Network error submitting Litecoin deposit")
    } finally {
      setLoading(false)
    }
  }

  const usdEquivalent = amount && !isNaN(Number(amount)) ? (Number(amount) / kesToUsdRate).toFixed(2) : "0.00"

  return (
    <div className="w-full max-w-xl mx-auto bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#22252C] overflow-hidden">
      {/* Current Balance Header */}
      <div className="bg-slate-50/60 dark:bg-black p-4 border-b border-slate-200 dark:border-[#22252C] flex justify-between items-center">
        <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
          CURRENT WALLET BALANCE
        </span>
        <div className="bg-[#2E90FA]/10 text-[#2E90FA] dark:text-[#3B82F6] border border-[#2E90FA]/20 px-2.5 py-0.5 rounded-full font-bold text-xs flex items-center gap-1.5">
          <Wallet className="h-3.5 w-3.5" />
          <span>KES {currentBalance.toLocaleString()}</span>
        </div>
      </div>

      {/* Method Switcher */}
      <div className="px-4 sm:px-5 pt-4">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-black border border-slate-200 dark:border-[#262934]">
          <button
            type="button"
            onClick={() => {
              setMethod("mpesa")
              setError("")
              setPaymentStatus("idle")
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
              method === "mpesa"
                ? "bg-[#245BDB] text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Smartphone className="h-4 w-4" />
            <span>M-Pesa Instant STK</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMethod("ltc")
              setError("")
              setPaymentStatus("idle")
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
              method === "ltc"
                ? "bg-[#245BDB] text-white shadow"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Coins className="h-4 w-4 text-amber-400" />
            <span>Litecoin (LTC)</span>
          </button>
        </div>
      </div>

      {method === "mpesa" ? (
        <form onSubmit={handleMpesaSubmit} className="p-4 sm:p-5 flex flex-col gap-4">
          {error && (
            <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-500 flex items-center gap-2 border border-red-500/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {paymentStatus === "pending" && (
            <div className="rounded-xl bg-blue-500/10 p-5 text-center border border-blue-500/20 space-y-3">
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#2E90FA]" />
              <div>
                <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Check your phone for M-Pesa prompt</p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">Enter your secure PIN to complete deposit</p>
              </div>
              <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={checkingStatusManually}
                  onClick={checkStatusNow}
                  className="h-8 px-3 text-xs font-bold rounded-xl border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {checkingStatusManually ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>I have entered PIN — Verify Now</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {paymentStatus === "success" && (
            <div className="rounded-xl bg-emerald-500/10 p-5 text-center border border-emerald-500/20 space-y-2">
              <CheckCircle className="mx-auto h-7 w-7 text-emerald-500" />
              <p className="font-bold text-xs sm:text-sm text-emerald-600 dark:text-emerald-400">Deposit Successful!</p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Refreshing your wallet balance...</p>
            </div>
          )}

          {paymentStatus !== "success" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  DEPOSIT AMOUNT (KES)
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount in KES"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={1}
                  required
                  className="h-9 sm:h-10 bg-white dark:bg-black border-slate-200 dark:border-[#262934] rounded-xl text-xs font-semibold"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleQuickAmount(amt)}
                      className={`px-2.5 py-1 border rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        amount === amt.toString()
                          ? "bg-[#245BDB] text-white border-[#245BDB]"
                          : "bg-slate-50 dark:bg-black border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300 hover:border-[#245BDB]"
                      }`}
                    >
                      KES {amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  M-PESA PHONE NUMBER
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="0712345678 or 254712345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  className="h-9 sm:h-10 bg-white dark:bg-black border-slate-200 dark:border-[#262934] rounded-xl text-xs font-semibold"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-9 sm:h-10 bg-[#16A34A] hover:bg-[#15803D] active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                disabled={loading || !amount || !phoneNumber}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <MpesaWhiteIcon />
                    <span>
                      {amount && !isNaN(Number(amount))
                        ? `Deposit KES ${Number(amount).toLocaleString()} via M-Pesa`
                        : "Initiate M-Pesa Deposit"}
                    </span>
                  </>
                )}
              </Button>
            </>
          )}
        </form>
      ) : (
        <form onSubmit={handleLtcSubmit} className="p-6 flex flex-col gap-5">
          {error && (
            <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-500 flex items-center gap-2 border border-red-500/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {paymentStatus === "ltc_submitted" && (
            <div className="rounded-xl bg-emerald-500/10 p-4 border border-emerald-500/20 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
                <CheckCircle className="h-4 w-4" />
                <span>Litecoin Transaction Submitted!</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Our team has been notified via Telegram and will credit your wallet immediately after blockchain confirmation.
              </p>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#181D29] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-amber-500">
                Official Bambi Proxy LTC Wallet
              </span>
              <span className="text-[10px] font-semibold text-slate-400">Rate: 1 USD = KES {kesToUsdRate}</span>
            </div>

            {ltcAddress ? (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white dark:bg-[#000000] border border-slate-200 dark:border-[#181D29]">
                <code className="text-xs font-mono text-slate-800 dark:text-slate-200 break-all flex-1">
                  {ltcAddress}
                </code>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyAddress}
                  className="h-8 px-2.5 shrink-0 text-xs font-semibold"
                >
                  {copiedLtc ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-amber-500">
                Litecoin receiving address not yet configured by administrator. Contact Telegram support for direct crypto address.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
                Amount in KES (Min 100)
              </Label>
              <Input
                type="number"
                placeholder="e.g. 1300"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={100}
                required
                className="h-11 bg-white dark:bg-black border-slate-200 dark:border-[#181D29] rounded-xl text-xs font-semibold"
              />
              <p className="text-[11px] text-slate-400">Approx. USD Equivalent: <strong>${usdEquivalent}</strong></p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
                LTC Amount Sent (Optional)
              </Label>
              <Input
                type="number"
                step="any"
                placeholder="e.g. 0.145"
                value={ltcAmountSent}
                onChange={(e) => setLtcAmountSent(e.target.value)}
                className="h-11 bg-white dark:bg-black border-slate-200 dark:border-[#181D29] rounded-xl text-xs font-semibold"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              Blockchain Transaction Hash (TxID)
            </Label>
            <Input
              type="text"
              placeholder="Paste your 64-character Litecoin transaction hash"
              value={ltcTxId}
              onChange={(e) => setLtcTxId(e.target.value)}
              required
              className="h-11 bg-white dark:bg-black border-slate-200 dark:border-[#181D29] rounded-xl font-mono text-xs"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !amount || !ltcTxId}
            className="w-full h-12 bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting TxID...</span>
              </>
            ) : (
              <>
                <Coins className="h-4 w-4" />
                <span>Submit Litecoin Payment for Verification</span>
              </>
            )}
          </Button>
        </form>
      )}
    </div>
  )
}
