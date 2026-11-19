"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { 
  X, 
  Wallet, 
  Smartphone, 
  Coins, 
  Copy, 
  Check, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  QrCode,
  ShieldCheck,
  TrendingUp,
  RefreshCw,
} from "lucide-react"

interface RechargeModalProps {
  isOpen: boolean
  onClose: () => void
  currentBalance: number
  onSuccess?: (newBalance?: number) => void
  initialMethod?: "mpesa" | "ltc"
}

const MPESA_QUICK_AMOUNTS = [200, 500, 1000, 2500, 5000]
const CRYPTO_QUICK_USDT = [5, 10, 25, 50, 100]

export function RechargeModal({
  isOpen,
  onClose,
  currentBalance,
  onSuccess,
  initialMethod = "mpesa",
}: RechargeModalProps) {
  const [method, setMethod] = useState<"mpesa" | "ltc">(initialMethod)

  // M-Pesa fields (Amount in KES)
  const [kesAmount, setKesAmount] = useState<string>("500")
  const [phoneNumber, setPhoneNumber] = useState<string>("")

  // Crypto fields (Amount in USDT as explicitly requested)
  const [usdtAmount, setUsdtAmount] = useState<string>("10")
  const [ltcTxId, setLtcTxId] = useState<string>("")
  const [ltcAddress, setLtcAddress] = useState<string>("")
  const [kesToUsdRate, setKesToUsdRate] = useState<number>(130)
  const [ltcPriceUsd, setLtcPriceUsd] = useState<number>(85)
  const [copiedLtc, setCopiedLtc] = useState(false)
  const [showQr, setShowQr] = useState(false)

  // Submission & status states
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<
    "idle" | "pending_stk" | "success" | "ltc_submitted" | "failed"
  >("idle")
  const [statusMessage, setStatusMessage] = useState("")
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

  // Fetch website LTC settings on mount
  useEffect(() => {
    fetch("/api/ltc/submit")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          if (data.ltcAddress) setLtcAddress(data.ltcAddress)
          if (data.kesToUsdRate) setKesToUsdRate(data.kesToUsdRate)
        }
      })
      .catch(() => {})
  }, [])

  // Sync initial method if changed externally
  useEffect(() => {
    if (initialMethod) setMethod(initialMethod)
  }, [initialMethod, isOpen])

  // Reset state on open/close
  useEffect(() => {
    if (!isOpen) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
      activePollUrlRef.current = null
      pollAttemptsRef.current = 0
      setLoading(false)
      setError("")
      setPaymentStatus("idle")
      setStatusMessage("")
      setShowQr(false)
      setCheckingStatusManually(false)
    }
  }, [isOpen])

  // Lock scroll when modal is open
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && paymentStatus !== "pending_stk") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen, onClose, paymentStatus])

  if (!isOpen) return null

  // Calculate live numbers
  const parsedKes = method === "mpesa"
    ? Math.max(0, Number.parseInt(kesAmount) || 0)
    : Math.max(0, Math.round((Number.parseFloat(usdtAmount) || 0) * kesToUsdRate))

  const parsedUsdt = method === "mpesa"
    ? Math.round((parsedKes / kesToUsdRate) * 100) / 100
    : Math.max(0, Number.parseFloat(usdtAmount) || 0)

  const estimatedLtc = Math.round((parsedUsdt / ltcPriceUsd) * 10000) / 10000

  const balanceAfterDeposit = currentBalance + parsedKes

  const handleCopyAddress = () => {
    if (ltcAddress) {
      navigator.clipboard.writeText(ltcAddress)
      setCopiedLtc(true)
      setTimeout(() => setCopiedLtc(false), 2000)
    }
  }

  // Handle M-Pesa STK Push Submission
  const handleMpesaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (parsedKes < 1) {
      setError("Minimum top-up amount is KES 1")
      return
    }

    const cleanPhone = phoneNumber.replace(/\D/g, "")
    if (!cleanPhone.match(/^(254|0)?[17]\d{8}$/)) {
      setError("Please enter a valid Safaricom M-Pesa phone number (e.g. 0712345678)")
      return
    }

    const formattedPhone = cleanPhone.startsWith("254")
      ? cleanPhone
      : cleanPhone.startsWith("0")
        ? `254${cleanPhone.slice(1)}`
        : `254${cleanPhone}`

    setLoading(true)
    setPaymentStatus("pending_stk")
    setStatusMessage("Sending STK push prompt to your phone...")

    try {
      // 1. Create Top-Up Record
      const topUpRes = await fetch("/api/topup/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parsedKes, phoneNumber: formattedPhone }),
      })
      const topUpData = await topUpRes.json()

      if (!topUpData.success) {
        setError(topUpData.error || "Failed to create top-up record")
        setPaymentStatus("failed")
        setLoading(false)
        return
      }

      // 2. Trigger STK Push
      const stkRes = await fetch("/api/palpluss/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topUpId: topUpData.topUp.id }),
      })
      const stkData = await stkRes.json()

      if (!stkData.success) {
        setError(stkData.error || "Failed to trigger M-Pesa STK push")
        setPaymentStatus("failed")
        setLoading(false)
        return
      }

      setStatusMessage("STK prompt sent! Please enter your M-Pesa PIN on your phone...")

      // 3. Build query-status URL with all possible identifiers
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
            setStatusMessage(`Deposit of KES ${parsedKes.toLocaleString()} completed successfully!`)
            setLoading(false)
            onSuccess?.(balanceAfterDeposit)
            return true
          }

          if (isFailed) {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setPaymentStatus("failed")
            setError(statusData.error || statusData.message || "M-Pesa payment cancelled or failed. Please try again.")
            setLoading(false)
            return true
          }
        } catch {
          // Network hiccup - ignore and keep checking
        }
        return false
      }

      // Poll status every 2 seconds (up to 60 attempts = 120 seconds)
      pollIntervalRef.current = setInterval(async () => {
        pollAttemptsRef.current += 1
        if (pollAttemptsRef.current >= 60) {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
          setPaymentStatus("failed")
          setError("Payment authorization timed out. If money was deducted, click 'Verify Now' below or check your wallet in a moment.")
          setLoading(false)
          return
        }

        await checkPaymentOnce()
      }, 2000)
    } catch {
      setError("Network error while initiating M-Pesa deposit")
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
        setStatusMessage(`Deposit of KES ${parsedKes.toLocaleString()} completed successfully!`)
        setLoading(false)
        onSuccess?.(balanceAfterDeposit)
      } else if (isFailed) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current)
          pollIntervalRef.current = null
        }
        setPaymentStatus("failed")
        setError(statusData.error || statusData.message || "M-Pesa payment was cancelled or failed.")
        setLoading(false)
      }
    } catch {
      // Ignored
    } finally {
      setCheckingStatusManually(false)
    }
  }

  // Handle Litecoin Crypto Submission (Amount in USDT)
  const handleCryptoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (parsedUsdt < 1) {
      setError("Minimum cryptocurrency deposit is 1 USDT")
      return
    }

    const cleanTxId = ltcTxId.trim()
    if (!cleanTxId || cleanTxId.length < 16) {
      setError("Please enter your valid Litecoin Transaction Hash (TxID)")
      return
    }

    setLoading(true)

    try {
      const res = await fetch("/api/ltc/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountKes: parsedKes,
          amountLtc: estimatedLtc,
          customerTxId: cleanTxId,
        }),
      })

      const data = await res.json()

      if (!data.success) {
        setError(data.error || "Failed to submit Litecoin deposit")
        setLoading(false)
        return
      }

      setPaymentStatus("ltc_submitted")
      setStatusMessage("Your Litecoin deposit has been submitted for automated blockchain verification. Your balance will be credited upon confirmation.")
      setLoading(false)
      onSuccess?.()
    } catch {
      setError("Network error while submitting Litecoin deposit")
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="recharge-modal-title"
        className="w-full max-w-2xl bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
      >
        {/* Top Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-white dark:bg-black">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-[#245BDB] dark:text-[#3B82F6] flex items-center justify-center shrink-0">
              <Wallet className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="recharge-modal-title" className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Recharge
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Deposit funds to your Bambi Proxy wallet
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close recharge modal"
            className="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Modal Body: Two Column Desktop, Single Column Mobile */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 no-scrollbar">
          {paymentStatus === "success" ? (
            <div className="py-8 px-4 text-center space-y-3">
              <div className="h-16 w-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Deposit Successful!</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 max-w-sm mx-auto">
                {statusMessage}
              </p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-800 dark:text-zinc-200 max-w-xs mx-auto">
                New Balance: KES {balanceAfterDeposit.toLocaleString()}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-6 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : paymentStatus === "ltc_submitted" ? (
            <div className="py-8 px-4 text-center space-y-3">
              <div className="h-16 w-16 mx-auto rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <Coins className="h-9 w-9" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Litecoin Deposit Submitted</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 max-w-md mx-auto leading-relaxed">
                {statusMessage}
              </p>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-left max-w-sm mx-auto space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Amount (USDT):</span>
                  <span className="text-slate-900 dark:text-white font-bold">{parsedUsdt} USDT</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Credit Amount (KES):</span>
                  <span className="text-emerald-500 font-bold">KES {parsedKes.toLocaleString()}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate pt-1">
                  TxID: {ltcTxId}
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-6 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  Close &amp; Check Records
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* LEFT COLUMN: Payment Method Selection & Inputs */}
              <div className="md:col-span-7 space-y-4">
                {/* 1. Payment Method Selectable Radio Cards */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Method 1: M-Pesa */}
                    <button
                      type="button"
                      onClick={() => { setMethod("mpesa"); setError("") }}
                      className={`flex flex-col items-start text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                        method === "mpesa"
                          ? "bg-emerald-500/10 border-emerald-500 text-slate-900 dark:text-white ring-1 ring-emerald-500/30"
                          : "bg-white dark:bg-black border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1.5">
                        <div className="h-7 w-7 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                          <Smartphone className="h-3.5 w-3.5" />
                        </div>
                        <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                          method === "mpesa"
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-300 dark:border-zinc-700"
                        }`}>
                          {method === "mpesa" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <span className="text-xs font-bold leading-tight">M-Pesa STK</span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-400 mt-0.5">Instant Mobile (KES)</span>
                    </button>

                    {/* Method 2: Cryptocurrency / LTC */}
                    <button
                      type="button"
                      onClick={() => { setMethod("ltc"); setError("") }}
                      className={`flex flex-col items-start text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                        method === "ltc"
                          ? "bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white ring-1 ring-amber-500/30"
                          : "bg-white dark:bg-black border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1.5">
                        <div className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                          <Coins className="h-3.5 w-3.5" />
                        </div>
                        <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                          method === "ltc"
                            ? "border-amber-500 bg-amber-500 text-white"
                            : "border-slate-300 dark:border-zinc-700"
                        }`}>
                          {method === "ltc" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <span className="text-xs font-bold leading-tight">Cryptocurrency</span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-400 mt-0.5">USDT / Litecoin (LTC)</span>
                    </button>
                  </div>
                </div>

                {/* 2. DYNAMIC INPUTS ACCORDING TO SELECTION */}
                {method === "mpesa" ? (
                  /* M-PESA FORM (ENTER AMOUNT IN KES) */
                  <form onSubmit={handleMpesaSubmit} className="space-y-3.5">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                          Amount to Deposit (KES)
                        </label>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Min KES 1
                        </span>
                      </div>

                      {/* Quick KES Pills */}
                      <div className="grid grid-cols-5 gap-1.5 mb-2">
                        {MPESA_QUICK_AMOUNTS.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setKesAmount(val.toString())}
                            className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                              kesAmount === val.toString()
                                ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                                : "bg-slate-50 dark:bg-black border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700"
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>

                      {/* KES Amount Input Field */}
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400 dark:text-zinc-500">
                          KES
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={kesAmount}
                          onChange={(e) => setKesAmount(e.target.value)}
                          placeholder="e.g. 500"
                          className="w-full h-11 pl-12 pr-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black text-slate-900 dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* M-Pesa Phone Number Field */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
                        M-Pesa Phone Number
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <Smartphone className="h-4 w-4" />
                        </span>
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="0712345678 or 254..."
                          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black text-slate-900 dark:text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                        An STK Push prompt will appear on your phone to complete payment.
                      </p>
                    </div>

                    {/* Status feedback */}
                    {error && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}

                    {paymentStatus === "pending_stk" && (
                      <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-[#245BDB] dark:text-[#3B82F6] flex flex-col gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                          <span className="font-semibold">{statusMessage}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            disabled={checkingStatusManually}
                            onClick={checkStatusNow}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                          >
                            {checkingStatusManually ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin" />
                                <span>Verifying...</span>
                              </>
                            ) : (
                              <>
                                <RefreshCw className="h-3 w-3" />
                                <span>I have entered PIN — Verify Now</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                ) : (
                  /* CRYPTO FORM (ENTER AMOUNT IN USDT) */
                  <form onSubmit={handleCryptoSubmit} className="space-y-3.5">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                          Amount to Deposit (USDT)
                        </label>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Min 1 USDT
                        </span>
                      </div>

                      {/* Quick USDT Pills */}
                      <div className="grid grid-cols-5 gap-1.5 mb-2">
                        {CRYPTO_QUICK_USDT.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setUsdtAmount(val.toString())}
                            className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                              usdtAmount === val.toString()
                                ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                                : "bg-slate-50 dark:bg-black border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700"
                            }`}
                          >
                            ${val}
                          </button>
                        ))}
                      </div>

                      {/* USDT Amount Input Field */}
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          step="0.1"
                          value={usdtAmount}
                          onChange={(e) => setUsdtAmount(e.target.value)}
                          placeholder="e.g. 10"
                          className="w-full h-11 pl-3.5 pr-16 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black text-slate-900 dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-amber-500 dark:text-amber-400">
                          USDT
                        </span>
                      </div>

                      {/* Live conversion banner */}
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-zinc-300 font-medium">
                          Wallet Credit:
                        </span>
                        <span className="font-extrabold text-amber-600 dark:text-[#FBBF24]">
                          KES {parsedKes.toLocaleString()} (≈ {estimatedLtc} LTC)
                        </span>
                      </div>
                    </div>

                    {/* Official LTC Address Box */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                          Bambi Proxy Official Litecoin (LTC) Address
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowQr(!showQr)}
                          className="text-[11px] text-[#245BDB] dark:text-[#3B82F6] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="h-3 w-3" />
                          <span>{showQr ? "Hide QR" : "Show QR"}</span>
                        </button>
                      </div>

                      {showQr && (
                        <div className="p-3 rounded-xl bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 text-center flex flex-col items-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                              ltcAddress || "BAMBI_LTC_WALLET"
                            )}`}
                            alt="Litecoin Deposit QR Code"
                            className="w-32 h-32 rounded-lg border border-slate-200 dark:border-zinc-800"
                          />
                          <span className="text-[10px] text-slate-400 mt-1">Scan with any Litecoin wallet app</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-zinc-800">
                        <span className="text-[11px] font-mono text-slate-800 dark:text-zinc-200 truncate flex-1 select-all px-1">
                          {ltcAddress || "Loading official address..."}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyAddress}
                          className="h-8 px-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        >
                          {copiedLtc ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                              <span className="text-emerald-500 text-[10px]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span className="text-[10px]">Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Transaction Hash (TxID) Input */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
                        Your Litecoin Transaction Hash (TxID)
                      </label>
                      <input
                        type="text"
                        value={ltcTxId}
                        onChange={(e) => setLtcTxId(e.target.value)}
                        placeholder="Paste the 64-character blockchain TxID..."
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black text-slate-900 dark:text-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        Send {estimatedLtc} LTC to the address above, then paste your TxID here.
                      </p>
                    </div>

                    {error && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}
                  </form>
                )}
              </div>

              {/* RIGHT COLUMN: Deposit Breakdown & Continue Button */}
              <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-black p-4 sm:p-5 space-y-4">
                <div className="space-y-3 text-xs">
                  {/* Total Deposit */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400 font-medium">
                      Total Deposit:
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {method === "mpesa" 
                        ? `KES ${parsedKes.toLocaleString()}` 
                        : `${parsedUsdt} USDT`}
                    </span>
                  </div>

                  {method === "ltc" && (
                    <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-zinc-400 -mt-2">
                      <span>KES Equivalent:</span>
                      <span className="font-semibold text-slate-700 dark:text-zinc-200">
                        KES {parsedKes.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {/* Dotted Divider */}
                  <div className="border-t border-dashed border-slate-200 dark:border-zinc-800" />

                  {/* Current Balance */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400 font-medium">
                      Current Balance:
                    </span>
                    <span className="font-bold text-slate-700 dark:text-zinc-300">
                      KES {currentBalance.toLocaleString()}
                    </span>
                  </div>

                  {/* Dotted Divider */}
                  <div className="border-t border-dashed border-slate-200 dark:border-zinc-800" />

                  {/* Balance After Deposit */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-zinc-300 font-bold">
                      Balance After Deposit:
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-[#4ADE80]">
                      KES {balanceAfterDeposit.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Main Action Button */}
                <div className="pt-2">
                  {method === "mpesa" ? (
                    paymentStatus === "pending_stk" ? (
                      <button
                        type="button"
                        disabled={checkingStatusManually}
                        onClick={checkStatusNow}
                        className="w-full h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold tracking-wide shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {checkingStatusManually ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying Payment...</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4" />
                            <span>I Have Completed Payment — Verify Now</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={loading || parsedKes < 1}
                        onClick={handleMpesaSubmit}
                        className="w-full h-11 px-4 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] disabled:opacity-50 text-white text-xs sm:text-sm font-bold tracking-wide shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Processing...</span>
                          </>
                        ) : (
                          <>
                            <span>Continue with M-Pesa</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled={loading || parsedUsdt < 1}
                      onClick={handleCryptoSubmit}
                      className="w-full h-11 px-4 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] disabled:opacity-50 text-white text-xs sm:text-sm font-bold tracking-wide shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span>Continue with Cryptocurrency</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="pt-1 flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-zinc-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span>Automated 256-bit encrypted transaction verification</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

