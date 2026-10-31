"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import { useState, useEffect } from "react"
import { Sun, Moon, Menu, X, Send, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BrandLogo } from "@/components/brand-logo"

interface PublicNavBarProps {
  mode?: "landing" | "login" | "register"
}

export function PublicNavBar({ mode = "landing" }: PublicNavBarProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => setMounted(true), [])

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Residential Proxies", href: "/residential-proxies" },
    { label: "Static ISP Proxies", href: "/static-isp-proxies" },
    { label: "Pricing", href: "/pricing" },
    { label: "Reviews", href: "/reviews" },
    { label: "Documentation", href: "/docs" },
    { label: "Support", href: "/support" },
  ]

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200 dark:border-[#181D29] flex items-center justify-between px-4 sm:px-6 md:px-10 transition-colors">
        {/* Brand Logo */}
        <div className="flex items-center">
          <BrandLogo size="sm" />
        </div>

        {/* Desktop Navigation Links */}
        {mode === "landing" && (
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors duration-150 tracking-wide"
              >
                {item.label}
              </Link>
            ))}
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

          {/* Mobile Hamburger Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 lg:hidden rounded-lg border border-slate-200 dark:border-[#181D29] bg-white dark:bg-black hover:bg-slate-100 dark:hover:bg-[#11151D] text-slate-700 dark:text-slate-300"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span className="sr-only">Toggle Mobile Navigation</span>
          </Button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="absolute top-16 left-0 right-0 bg-white dark:bg-black border-b border-slate-200 dark:border-[#181D29] shadow-2xl lg:hidden flex flex-col p-5 gap-3.5 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
            {mode === "landing" && (
              <>
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white py-2 border-b border-slate-100 dark:border-[#181D29]/60 flex items-center justify-between"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3 w-3 opacity-40" />
                  </Link>
                ))}

                <a
                  href="https://t.me/bambiproxy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#245BDB] dark:text-[#3B82F6] hover:text-[#1677FF] py-2 border-b border-slate-100 dark:border-[#181D29]/60 flex items-center gap-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Send className="h-3 w-3" />
                  <span>Join Telegram Support</span>
                </a>

                <div className="pt-2 flex flex-col gap-2">
                  <Link
                    href="/login"
                    className="text-center text-xs font-semibold text-slate-700 dark:text-slate-300 py-2.5 rounded-lg border border-slate-200 dark:border-[#181D29] hover:bg-slate-50 dark:hover:bg-[#11151D]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login to Account
                  </Link>
                  <Link
                    href="/register"
                    className="text-center text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white py-2.5 rounded-lg shadow-md shadow-blue-600/20"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started with BAMBI PROXY
                  </Link>
                </div>
              </>
            )}

            {mode === "login" && (
              <Link
                href="/register"
                className="text-center text-xs font-bold bg-[#245BDB] text-white py-2.5 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Create Account
              </Link>
            )}

            {mode === "register" && (
              <Link
                href="/login"
                className="text-center text-xs font-bold border border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white py-2.5 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Login
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Persistent floating Telegram support button in bottom right corner */}
      <aside aria-label="Support Floating Action">
        <a
          href="https://t.me/bambiproxy"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-black border border-slate-200 dark:border-[#245BDB]/40 text-slate-900 dark:text-white shadow-xl hover:border-[#1677FF] hover:scale-105 transition-all text-xs font-semibold group"
          title="Direct Telegram Support"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]"></span>
          </span>
          <Send className="h-3.5 w-3.5 text-[#245BDB] dark:text-[#3B82F6] group-hover:rotate-12 transition-transform" />
          <span className="hidden sm:inline">Telegram Support</span>
        </a>
      </aside>
    </>
  )
}
