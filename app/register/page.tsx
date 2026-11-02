"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react"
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

export default function RegisterPage() {
  const router = useRouter()
  const rightPanelRef = useRef<HTMLDivElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [acceptedPolicies, setAcceptedPolicies] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  // Verification code modal state
  const [showCodeModal, setShowCodeModal] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [modalResending, setModalResending] = useState(false)
  const [modalError, setModalError] = useState("")
  const [modalInfoMessage, setModalInfoMessage] = useState("")

  useEffect(() => {
    if (typeof window !== "undefined") {
      const oauthError = new URLSearchParams(window.location.search).get("error")
      if (oauthError) {
        setError(oauthError)
      }
    }
  }, [])

  const handleGoogleSignIn = () => {
    setError("")
    setGoogleLoading(true)
    window.location.href = "/api/auth/google?mode=register"
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      setLoading(false)
      return
    }

    if (!acceptedPolicies) {
      setError("Please read and accept the Bambi Proxy service policies to continue.")
      setLoading(false)
      return
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.toLowerCase().trim(),
          password,
          confirmPassword,
          acceptedPolicies,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Registration failed")
        return
      }

      // If server requires email verification code, open popup modal
      if (data.requiresVerification) {
        setShowCodeModal(true)
        setModalInfoMessage(data.message || "A 6-digit verification code has been sent to your email.")
        setModalError("")
        return
      }

      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = async (code: string) => {
    setModalLoading(true)
    setModalError("")
    try {
      const res = await fetch("/api/auth/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setModalError(data.error || "Verification failed. Please check the code.")
        return
      }

      router.push("/dashboard")
      router.refresh()
    } catch {
      setModalError("Verification failed. Please try again.")
    } finally {
      setModalLoading(false)
    }
  }

  const handleResendCode = async () => {
    setModalResending(true)
    setModalError("")
    try {
      const res = await fetch("/api/auth/register/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setModalError(data.error || "Failed to resend code.")
        return
      }

      setModalInfoMessage("A new verification code has been sent to your email.")
    } catch {
      setModalError("Failed to resend code. Please try again.")
    } finally {
      setModalResending(false)
    }
  }

  const handleCancelModal = () => {
    setShowCodeModal(false)
    setModalError("")
    setModalInfoMessage("")
    setTimeout(() => {
      emailInputRef.current?.focus()
    }, 150)
  }

  return (
    <div className="min-h-screen lg:h-screen pt-16 flex flex-col lg:flex-row lg:overflow-hidden bg-white dark:bg-black text-slate-900 dark:text-white font-sans transition-colors">
      <PublicNavBar mode="register" />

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
          style={{ backgroundImage: `url('/hero-bg.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060A12]/65 via-[#060A12]/75 to-black/90" />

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
            Scale globally.
            <br />
            Stay reliable.
          </h1>
          <p className="text-[15px] text-white/80 leading-relaxed font-normal">
            Join businesses and developers using Bambi Proxy for premium residential and dedicated static ISP proxies with instant delivery.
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
          {/* Heading & Subtitle Link */}
          <div className="mb-7">
            <h2 className="text-[28px] sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Create your account
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#2997FF] hover:text-[#147CE5] hover:underline transition-colors"
              >
                Log in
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
            <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-black" />
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">or</span>
            <div className="h-px flex-1 bg-[#E5E7EB] dark:bg-black" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label
                htmlFor="name"
                className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
              >
                Full name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-12 px-4 rounded-xl bg-[#F3F4F6] dark:bg-black border border-[#E5E7EB] dark:border-[#1E2433] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#2997FF]/25 focus-visible:border-[#2997FF] shadow-none transition-all text-sm"
              />
            </div>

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

            <label
              htmlFor="acceptPolicies"
              className="flex items-start gap-2.5 pt-1 cursor-pointer select-none"
            >
              <input
                id="acceptPolicies"
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] dark:border-[#2A3244] accent-[#33A8FF] cursor-pointer"
              />
              <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                I have read, understood, and accept the Bambi Proxy{" "}
                <Link href="/terms" className="font-semibold text-[#2997FF] hover:underline">
                  Terms &amp; Account Policy
                </Link>
                ,{" "}
                <Link href="/refund-policy" className="font-semibold text-[#2997FF] hover:underline">
                  Refund Policy
                </Link>
                , and{" "}
                <Link href="/privacy" className="font-semibold text-[#2997FF] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={loading || googleLoading}
                className="group w-full h-12 rounded-full bg-[#33A8FF] hover:bg-[#1E96F5] text-white font-semibold text-sm shadow-none transition-all duration-200"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span>Create an account</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                )}
              </Button>
            </div>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
            By signing up you agree to our{" "}
            <Link href="/terms" className="underline hover:text-slate-600 dark:hover:text-slate-300">
              Terms of Service
            </Link>
            ,{" "}
            <Link href="/acceptable-use" className="underline hover:text-slate-600 dark:hover:text-slate-300">
              Acceptable Use Policy
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-slate-600 dark:hover:text-slate-300">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Email Verification Modal */}
      <AuthCodeModal
        isOpen={showCodeModal}
        onClose={handleCancelModal}
        email={email}
        mode="register"
        title="Verify Your Email"
        subtitle="Enter the 6-digit code sent to your email to activate your account."
        verifyButtonText="Verify & Activate Account"
        onVerify={handleVerifyCode}
        onResend={handleResendCode}
        onCancel={handleCancelModal}
        loading={modalLoading}
        resending={modalResending}
        error={modalError}
        infoMessage={modalInfoMessage}
      />
    </div>
  )
}
