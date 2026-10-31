"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { useState, useEffect } from "react"
import {
  Sun,
  Moon,
  X,
  Send,
  ArrowRight,
  Home,
  Globe,
  Server,
  Tag,
  Star,
  BookOpen,
  LifeBuoy,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { BrandLogo } from "@/components/brand-logo"

interface PublicNavBarProps {
  mode?: "landing" | "login" | "register"
}

function StaggeredMenuIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 18" fill="none" className={className} aria-hidden="true">
      <path d="M2 2.5H20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M2 9H13.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M2 15.5H20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

export function PublicNavBar({ mode = "landing" }: PublicNavBarProps) {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [mobileMenuOpen])

  const navLinks = [
    { label: "Home", href: "/", icon: Home },
    { label: "Residential Proxies", href: "/residential-proxies", icon: Globe },
    { label: "Static ISP Proxies", href: "/static-isp-proxies", icon: Server },
    { label: "Pricing", href: "/pricing", icon: Tag },
    { label: "Reviews", href: "/reviews", icon: Star },
    { label: "Documentation", href: "/docs", icon: BookOpen },
    { label: "Support", href: "/support", icon: LifeBuoy },
  ]

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200 dark:border-[#181D29] flex items-center justify-between px-4 sm:px-6 md:px-10 transition-colors">
        {/* Left: Mobile 3-Line Menu Trigger + Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle mobile navigation"
            className="h-9 w-9 lg:hidden rounded-lg flex items-center justify-center text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <StaggeredMenuIcon className="h-5 w-5" />
          </button>
          <BrandLogo size="sm" />
        </div>

        {/* Desktop Navigation Links with Visible Icons */}
        {mode === "landing" && (
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6">
            {navLinks.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(`${item.href}/`))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors duration-150 tracking-wide ${
                    isActive
                      ? "text-[#245BDB] dark:text-[#3B82F6]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        )}

        {/* Right side actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Telegram Support Quick Badge */}
          <a
            href="https://t.me/bambiproxy"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] text-[#245BDB] dark:text-[#3B82F6] hover:bg-slate-50 dark:hover:bg-[#181D29] transition-colors"
            title="Telegram Support"
          >
            <Send className="h-3 w-3 text-[#245BDB]" />
            <span>Telegram</span>
          </a>

          {/* Theme Switcher */}
          {mounted && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-100 dark:hover:bg-[#11151D] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#245BDB]" />
              )}
              <span className="sr-only">Toggle theme</span>
            </Button>
          )}

          {/* Desktop Auth CTA */}
          <div className="hidden sm:flex items-center gap-2.5">
            {mode === "landing" && (
              <>
                <Link
                  href="/login"
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors px-3 py-1.5"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white px-3.5 py-1.5 rounded-lg transition-all shadow-md shadow-blue-600/20 hover:scale-[1.02]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </>
            )}

            {mode === "login" && (
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 text-xs font-bold border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-[#11151D] text-slate-900 dark:text-white px-3.5 py-1.5 rounded-lg transition-colors"
              >
                Create Account
              </Link>
            )}

            {mode === "register" && (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-[#11151D] text-slate-900 dark:text-white px-3.5 py-1.5 rounded-lg transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Smartphone Full-Width (100%) Navigation Menu Drawer with Close Button X */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-0 z-[60] w-full h-[100dvh] bg-white dark:bg-[#16171B] flex flex-col lg:hidden animate-in slide-in-from-left duration-200"
        >
          {/* Drawer Header: Brand Logo on Left + Close Button X on Right */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#24272F] shrink-0">
            <div onClick={() => setMobileMenuOpen(false)}>
              <BrandLogo size="sm" />
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-[#E5E7EB] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5 stroke-[2]" />
            </button>
          </div>

          {/* Drawer Links */}
          <div className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-5 py-5 flex flex-col justify-between gap-6">
            <div className="space-y-1.5">
              {mode === "landing" && (
                <>
                  {navLinks.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname?.startsWith(`${item.href}/`))

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-[14px] font-medium transition-colors ${
                          isActive
                            ? "bg-slate-100 text-slate-900 font-semibold dark:bg-[#22242A] dark:text-white"
                            : "text-slate-700 hover:bg-slate-100 dark:text-[#D1D5DB] dark:hover:bg-[#1E2026] dark:hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3.5">
                          <item.icon className="h-5 w-5 shrink-0 stroke-[1.75] text-slate-500 dark:text-[#9CA3AF]" />
                          <span>{item.label}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 opacity-40" />
                      </Link>
                    )
                  })}

                  <a
                    href="https://t.me/bambiproxy"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-[14px] font-medium text-[#0A84FF] hover:bg-[#0A84FF]/10 transition-colors"
                  >
                    <Send className="h-5 w-5 shrink-0 stroke-[1.75]" />
                    <span>Join Telegram Support</span>
                  </a>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2.5 pt-4 border-t border-slate-200 dark:border-[#24272F]">
              {mode === "landing" && (
                <>
                  <Link
                    href="/login"
                    className="text-center text-sm font-semibold text-slate-800 dark:text-white py-3 rounded-xl border border-slate-200 dark:border-[#2D313B] hover:bg-slate-50 dark:hover:bg-[#22242A]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login to Account
                  </Link>
                  <Link
                    href="/register"
                    className="text-center text-sm font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white py-3 rounded-xl shadow-md shadow-blue-600/20"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started with Bambi Proxy
                  </Link>
                </>
              )}

              {mode === "login" && (
                <Link
                  href="/register"
                  className="text-center text-sm font-bold bg-[#245BDB] text-white py-3 rounded-xl"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Create Account
                </Link>
              )}

              {mode === "register" && (
                <Link
                  href="/login"
                  className="text-center text-sm font-bold border border-slate-200 dark:border-[#2D313B] text-slate-900 dark:text-white py-3 rounded-xl"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Persistent floating Telegram support button in bottom right corner */}
      <aside aria-label="Support Floating Action">
        <a
          href="https://t.me/bambiproxy"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-black border border-slate-200 dark:border-[#245BDB]/40 text-slate-900 dark:text-white shadow-xl hover:border-[#1677FF] hover:scale-105 transition-all text-xs font-semibold group"
          title="Direct Telegram Support"
        >
          <Send className="h-3.5 w-3.5 text-[#245BDB] dark:text-[#3B82F6] group-hover:rotate-12 transition-transform" />
          <span className="hidden sm:inline">Telegram Support</span>
        </a>
      </aside>
    </>
  )
}
