"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { X, MailCheck, ShieldCheck, Loader2, RotateCw, AlertCircle, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface AuthCodeModalProps {
  isOpen: boolean
  onClose: () => void
  email: string
  title?: string
  subtitle?: string
  verifyButtonText?: string
  mode?: "register" | "2fa"
  onVerify: (code: string) => Promise<void>
  onResend: () => Promise<void>
  onCancel?: () => void
  loading?: boolean
  resending?: boolean
  error?: string
  infoMessage?: string
}

export function AuthCodeModal({
  isOpen,
  onClose,
  email,
  title,
  subtitle,
  verifyButtonText,
  mode = "register",
  onVerify,
  onResend,
  onCancel,
  loading = false,
  resending = false,
  error: externalError,
  infoMessage: externalInfo,
}: AuthCodeModalProps) {
  const [code, setCode] = useState("")
  const [localError, setLocalError] = useState("")
  const [resendCountdown, setResendCountdown] = useState(60)
  const inputRef = useRef<HTMLInputElement>(null)

  const activeError = externalError || localError
  const activeTitle = title || (mode === "2fa" ? "Two-Factor Verification" : "Verify Your Email")
  const defaultSubtitle =
    mode === "2fa"
      ? "Enter the 6-digit security code sent to your email to complete login."
      : "Enter the 6-digit verification code sent to your email to confirm your account."

  // Reset and auto-focus when modal opens
  useEffect(() => {
    if (isOpen) {
      setCode("")
      setLocalError("")
      setResendCountdown(60)
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Countdown timer for resend
  useEffect(() => {
    if (!isOpen || resendCountdown <= 0) return
    const timer = setInterval(() => {
      setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [isOpen, resendCountdown])

  // Close on ESC key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCancel()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  if (!isOpen) return null

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData("text")
    const cleaned = pasted.replace(/[^0-9]/g, "").slice(0, 6)
    if (cleaned) {
      setCode(cleaned)
      setLocalError("")
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, "").slice(0, 6)
    setCode(cleaned)
    setLocalError("")
  }

  const handleVerifySubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const cleanCode = code.trim()
    if (!cleanCode || cleanCode.length < 6) {
      setLocalError("Please enter the complete 6-digit code")
      return
    }
    setLocalError("")
    await onVerify(cleanCode)
  }

  const handleResendClick = async () => {
    if (resendCountdown > 0 || resending || loading) return
    setLocalError("")
    await onResend()
    setResendCountdown(60)
    setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
  }

  const handleCancel = () => {
    setCode("")
    setLocalError("")
    if (onCancel) {
      onCancel()
    } else {
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 transition-all duration-200 animate-in fade-in"
      onClick={(e) => {
        // Close if clicking outside the modal dialog box
        if (e.target === e.currentTarget) {
          handleCancel()
        }
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-black border border-slate-200 dark:border-[#1E2433] p-6 sm:p-8 shadow-2xl text-slate-900 dark:text-white transition-all scale-100 animate-in zoom-in-95">
        {/* Top-Right 'X' Close Button */}
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Close verification modal"
          className="absolute right-4 top-4 sm:right-5 sm:top-5 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header Icon */}
        <div className="flex justify-center mb-4">
          <div className="h-12 w-12 rounded-2xl bg-[#245BDB]/10 dark:bg-[#245BDB]/20 border border-[#245BDB]/30 flex items-center justify-center text-[#245BDB] dark:text-[#3B82F6]">
            {mode === "2fa" ? <ShieldCheck className="h-6 w-6" /> : <MailCheck className="h-6 w-6" />}
          </div>
        </div>

        {/* Title & Email Info */}
        <div className="text-center mb-6">
          <h3 id="auth-modal-title" className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {activeTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            {subtitle || defaultSubtitle}
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-[#1E2433] text-xs font-mono font-semibold text-slate-800 dark:text-zinc-200">
            <span>{email}</span>
          </div>
        </div>

        {/* Status Messages */}
        {activeError && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs sm:text-sm text-red-600 dark:text-red-400 font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="flex-1">{activeError}</span>
          </div>
        )}

        {externalInfo && !activeError && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs sm:text-sm text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="flex-1">{externalInfo}</span>
          </div>
        )}

        {/* Code Input Form */}
        <form onSubmit={handleVerifySubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="modal-verification-code" className="sr-only">
              6-digit verification code
            </label>
            <div className="relative">
              <Input
                ref={inputRef}
                id="modal-verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="••••••"
                value={code}
                onChange={handleChange}
                onPaste={handlePaste}
                required
                className="h-14 sm:h-16 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#22252C] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus-visible:ring-2 focus-visible:ring-[#245BDB]/30 focus-visible:border-[#245BDB] transition-all text-2xl sm:text-3xl font-black font-mono text-center tracking-[0.35em] sm:tracking-[0.45em] shadow-none"
              />
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              You can type or paste your 6-digit code. Code valid for 10 minutes.
            </p>
          </div>

          {/* Action Buttons Below Input */}
          <div className="space-y-3 pt-1">
            {/* Primary Verify Button */}
            <Button
              type="submit"
              disabled={loading || code.trim().length < 6}
              className="w-full h-12 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying code...</span>
                </span>
              ) : (
                <span>{verifyButtonText || (mode === "2fa" ? "Verify & Log In" : "Verify Email")}</span>
              )}
            </Button>

            {/* Resend & Cancel Buttons in responsive 2-column grid */}
            <div className="grid grid-cols-2 gap-3">
              {/* Resend Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleResendClick}
                disabled={resendCountdown > 0 || resending || loading}
                className="h-11 rounded-xl border-slate-200 dark:border-[#22252C] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-zinc-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {resending ? (
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending...</span>
                  </span>
                ) : resendCountdown > 0 ? (
                  <span>Resend in {resendCountdown}s</span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Resend Code</span>
                  </span>
                )}
              </Button>

              {/* Cancel Button (allows changing email if wrong email is entered) */}
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={loading}
                className="h-11 rounded-xl border-slate-200 dark:border-[#22252C] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

