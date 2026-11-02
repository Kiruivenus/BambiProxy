"use client"

import type React from "react"
import { useState, useRef } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"

type Step = "request" | "reset" | "success"

export default function ForgotPasswordPage() {
  const rightPanelRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<Step>("request")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.toLowerCase().trim(), action: "send-code" }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Failed to send reset code")
        return
      }

      setStep("reset")
    } catch {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    if (!code) {
      setError("Please enter the reset code")
      return
    }

    setLoading(true)

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.toLowerCase().trim(), code, password, action: "reset-password" }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Failed to reset password")
        return
      }

      setStep("success")
    } catch {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen lg:h-screen pt-16 flex flex-col lg:flex-row lg:overflow-hidden bg-white dark:bg-black text-slate-900 dark:text-white font-sans transition-colors">
      <PublicNavBar mode="login" />

      {/* Left Photo Hero Panel: Static & non-scrollable */}
      <div 
        onWheel={(e) => {
          if (rightPanelRef.current) {
            rightPanelRef.current.scrollTop += e.deltaY
          }
        }}
        className="hidden lg:flex lg:w-1/2 lg:h-[calc(100vh-4rem)] relative overflow-hidden flex-col justify-between p-10 xl:p-14 bg-black shrink-0 select-none"
      >
        <div
          className="absolute inset-0 bg-cover bg-center scale-[1.02]"
          style={{ backgroundImage: `url('/login-bg.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/70 to-black/88" />

        {/* Top Row: Brand + Back Pill */}
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo size="md" textColor="text-white" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
        </div>

        {/* Center Headline */}
        <div className="relative z-10 my-auto max-w-md">
          <h1 className="text-4xl xl:text-[44px] font-extrabold tracking-tight text-white leading-[1.12] mb-4">
            Recover your account.
          </h1>
          <p className="text-[15px] text-white/80 leading-relaxed font-normal">
            Enter your registered email address to receive a one-time verification code and securely reset your password.
          </p>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 text-xs text-white/60 font-medium">
          &copy; {new Date().getFullYear()} Bambi Proxy
        </div>
      </div>

      {/* Right Clean Auth Form Panel: Scrollable on overflow */}
      <div 
        ref={rightPanelRef}
        className="flex-1 lg:w-1/2 lg:h-[calc(100vh-4rem)] flex justify-center px-4 sm:px-8 md:px-12 bg-white dark:bg-black overflow-y-auto"
      >
        <div className="w-full max-w-[400px] pt-4 sm:pt-6 lg:pt-10 pb-8 sm:pb-12">
          <div className="mb-6 sm:mb-7">
            <h2 className="text-[28px] sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {step === "request" && "Forgot password"}
              {step === "reset" && "Reset password"}
              {step === "success" && "Password updated"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Remember your password?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#2997FF] hover:text-[#147CE5] hover:underline transition-colors"
              >
                Log in
              </Link>
            </p>
          </div>

          {step === "request" && (
            <form onSubmit={handleSendCode} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="group w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span>Send reset code</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </Button>

              <p className="pt-1 text-center text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                Need manual account verification? Contact official Telegram or WhatsApp support via{" "}
                <Link href="/contact" className="underline hover:text-slate-600 dark:hover:text-slate-300">
                  Support Channels
                </Link>
                .
              </p>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="code"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Verification code
                  </Label>
                  <button
                    type="button"
                    onClick={() => setStep("request")}
                    className="text-xs font-semibold text-[#2997FF] hover:underline"
                  >
                    Resend code
                  </button>
                </div>
                <Input
                  id="code"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  className="h-12 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  New password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 pl-4 pr-11 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="confirmPassword"
                  className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  Confirm password
                </Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="h-12 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="group w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <span>Reset password</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </Button>
              </div>
            </form>
          )}

          {step === "success" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Your password has been successfully updated. You can now sign in with your new credentials.
                </p>
              </div>

              <Button
                asChild
                className="group w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200"
              >
                <Link href="/login">
                  <span className="inline-flex items-center gap-2">
                    <span>Continue to log in</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
