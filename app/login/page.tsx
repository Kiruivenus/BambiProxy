"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, MailCheck, RotateCw } from "lucide-react"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { AuthCodeModal } from "@/components/auth-code-modal"

function GoogleMark() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

function maskEmail(val: string): string {
  if (!val || !val.includes("@")) return val
  const [local, domain] = val.split("@")
  if (local.length <= 2) return `${local[0]}***@${domain}`
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`
}

export default function LoginPage() {
  const router = useRouter()
  const rightPanelRef = useRef<HTMLDivElement>(null)
  const codeInputRef = useRef<HTMLInputElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<"credentials" | "2fa">("credentials")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState("")
  const [resendCountdown, setResendCountdown] = useState(60)
  const [resending, setResending] = useState(false)

  // 2FA Popup Modal State
  const [show2FAModal, setShow2FAModal] = useState(false)
  const [modal2FALoading, setModal2FALoading] = useState(false)
  const [modal2FAResending, setModal2FAResending] = useState(false)
  const [modal2FAError, setModal2FAError] = useState("")
  const [modal2FAInfo, setModal2FAInfo] = useState("")

  const [error, setError] = useState("")
  const [infoMessage, setInfoMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const oauthError = new URLSearchParams(window.location.search).get("error")
      if (oauthError) {
        setError(oauthError)
      }
    }
  }, [])

  // 2FA countdown timer for inline view
  useEffect(() => {
    if (step !== "2fa" || resendCountdown <= 0) return
    const timer = setInterval(() => {
      setResendCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [step, resendCountdown])

  // Auto-focus code input when switching to 2FA inline
  useEffect(() => {
    if (step === "2fa") {
      setTimeout(() => {
        codeInputRef.current?.focus()
      }, 100)
    }
  }, [step])

  const handleGoogleSignIn = () => {
    setError("")
    setGoogleLoading(true)
    window.location.href = "/api/auth/google?mode=login"
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setInfoMessage("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.toLowerCase().trim(), password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Login failed")
        return
      }

      // If 2FA is activated on the user's account, pop up the 2FA modal
      if (data.requires2FA) {
        setShow2FAModal(true)
        setModal2FAInfo(data.message || "A 6-digit verification code has been sent to your email.")
        setModal2FAError("")
        return
      }

      // If 2FA is deactivated, just login directly
      if (data.user?.role === "admin" || data.user?.role === "superadmin") {
        router.push("/admin")
      } else {
        router.push("/dashboard")
      }
      router.refresh()
    } catch {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const handleModalVerify2FA = async (code: string) => {
    setModal2FALoading(true)
    setModal2FAError("")

    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setModal2FAError(data.error || "Verification failed")
        return
      }

      if (data.user?.role === "admin" || data.user?.role === "superadmin") {
        router.push("/admin")
      } else {
        router.push("/dashboard")
      }
      router.refresh()
    } catch {
      setModal2FAError("Failed to verify code. Please try again.")
    } finally {
      setModal2FALoading(false)
    }
  }

  const handleModalResend2FA = async () => {
    setModal2FAResending(true)
    setModal2FAError("")
    try {
      const res = await fetch("/api/auth/resend-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.toLowerCase().trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setModal2FAError(data.error || "Failed to resend code")
        return
      }
      setModal2FAInfo("A new verification code has been sent to your email.")
    } catch {
      setModal2FAError("Failed to resend code. Please try again.")
    } finally {
      setModal2FAResending(false)
    }
  }

  const handleCancel2FAModal = () => {
    setShow2FAModal(false)
    setModal2FAError("")
    setModal2FAInfo("")
    setTimeout(() => {
      emailInputRef.current?.focus()
    }, 150)
  }

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = twoFactorCode.trim()

    if (!cleanCode || cleanCode.length < 6) {
      setError("Please enter the complete 6-digit verification code")
      return
    }

    setError("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code: cleanCode,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Verification failed")
        return
      }

      if (data.user?.role === "admin" || data.user?.role === "superadmin") {
        router.push("/admin")
      } else {
        router.push("/dashboard")
      }
      router.refresh()
    } catch {
      setError("Failed to verify code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleResend2FA = async () => {
    if (resendCountdown > 0 || resending) return
    setResending(true)
    setError("")
    try {
      const res = await fetch("/api/auth/resend-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.toLowerCase().trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to resend code")
        return
      }
      setInfoMessage("A new verification code has been sent to your email.")
      setResendCountdown(60)
    } catch {
      setError("Failed to resend code. Please try again.")
    } finally {
      setResending(false)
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/60 to-black/85" />

        {/* Top Row: Brand + Back Pill */}
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo size="md" textColor="text-white" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
        </div>

        {/* Center Headline */}
        <div className="relative z-10 my-auto max-w-md">
          <h1 className="text-4xl xl:text-[44px] font-extrabold tracking-tight text-white leading-[1.12] mb-4">
            Welcome back.
          </h1>
          <p className="text-[15px] text-white/80 leading-relaxed font-normal">
            Log in to manage your residential and static ISP proxies, monitor usage, and scale your online business.
          </p>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 text-xs text-white/60 font-medium">
          &copy; {new Date().getFullYear()} Bambi Proxy
        </div>
      </div>

      {/* Right Clean Auth Form Panel */}
      <div 
        ref={rightPanelRef}
        className="flex-1 lg:w-1/2 lg:h-[calc(100vh-4rem)] flex justify-center px-4 sm:px-8 md:px-12 bg-white dark:bg-black overflow-y-auto"
      >
        <div className="w-full max-w-[400px] pt-4 sm:pt-6 lg:pt-10 pb-8 sm:pb-12">
          {/* ========================================================================= */}
          {/* STEP 1: CREDENTIALS (EMAIL & PASSWORD)                                    */}
          {/* ========================================================================= */}
          {step === "credentials" ? (
            <>
              {/* Heading & Subtitle Link */}
              <div className="mb-7">
                <h2 className="text-[28px] sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Log in
                </h2>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-[#2997FF] hover:text-[#147CE5] hover:underline transition-colors"
                  >
                    Sign up
                  </Link>
                </p>
              </div>

              {/* Continue with Google Pill Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full h-12 rounded-full bg-white hover:bg-slate-50 dark:bg-black dark:hover:bg-zinc-900 border border-[#E5E7EB] dark:border-[#1E2433] text-[13.5px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
                <span>Continue with Google</span>
              </button>

              {/* "or" Divider */}
              <div className="flex items-center gap-4 my-6">
                <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-zinc-800" />
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">or</span>
                <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-zinc-800" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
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
                    ref={emailInputRef}
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-12 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Password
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
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={keepLoggedIn}
                      onChange={(e) => setKeepLoggedIn(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-[#2997FF] focus:ring-[#2997FF]"
                    />
                    <span className="text-[13px] text-slate-600 dark:text-slate-400">
                      Keep me logged in
                    </span>
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-[13px] font-medium text-[#2997FF] hover:text-[#147CE5] hover:underline transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  disabled={loading || googleLoading}
                  className="group w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <span>Log in</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </Button>
              </form>
            </>
          ) : (
            /* ========================================================================= */
            /* STEP 2: 2FA VERIFICATION CODE ENTRY                                       */
            /* ========================================================================= */
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center space-y-2">
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#245BDB] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center mx-auto shadow-md shadow-blue-500/25">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Two-Factor Verification
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Enter the 6-digit verification code sent to{" "}
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">{maskEmail(email)}</span>
                </p>
              </div>

              {infoMessage && (
                <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-xs sm:text-sm text-blue-600 dark:text-blue-400 flex items-center gap-2">
                  <MailCheck className="h-4 w-4 shrink-0" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerify2FA} className="space-y-5">
                <div className="space-y-2">
                  <Label
                    htmlFor="twoFactorCode"
                    className="text-xs font-bold text-slate-700 dark:text-zinc-300 block text-center uppercase tracking-wider"
                  >
                    6-Digit Security Code
                  </Label>
                  <Input
                    ref={codeInputRef}
                    id="twoFactorCode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="••••••"
                    value={twoFactorCode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "")
                      setTwoFactorCode(val)
                    }}
                    required
                    className="h-14 px-4 rounded-2xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#22252C] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-2xl font-black font-mono text-center tracking-[0.4em]"
                  />
                  <p className="text-[11px] text-slate-400 text-center">
                    Code expires in 10 minutes.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={loading || twoFactorCode.trim().length < 6}
                  className="w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Verify &amp; Log In</span>
                  )}
                </Button>

                {/* Resend & Back actions */}
                <div className="flex flex-col items-center gap-3 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={handleResend2FA}
                    disabled={resendCountdown > 0 || resending}
                    className="text-[#2997FF] hover:text-[#147CE5] font-semibold transition-colors disabled:text-slate-400 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {resending ? (
                      <>
                        <RotateCw className="h-3 w-3 animate-spin" />
                        <span>Sending new code...</span>
                      </>
                    ) : resendCountdown > 0 ? (
                      <span>Resend code in {resendCountdown}s</span>
                    ) : (
                      <span>Resend code</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials")
                      setError("")
                      setInfoMessage("")
                      setTwoFactorCode("")
                    }}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-zinc-300 font-medium transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to login</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Two-Factor Verification Popup Modal */}
      <AuthCodeModal
        isOpen={show2FAModal}
        onClose={handleCancel2FAModal}
        email={email}
        mode="2fa"
        title="Two-Factor Verification"
        subtitle="Enter the 6-digit security code sent to your email to complete login."
        verifyButtonText="Verify & Log In"
        onVerify={handleModalVerify2FA}
        onResend={handleModalResend2FA}
        onCancel={handleCancel2FAModal}
        loading={modal2FALoading}
        resending={modal2FAResending}
        error={modal2FAError}
        infoMessage={modal2FAInfo}
      />
    </div>
  )
}
