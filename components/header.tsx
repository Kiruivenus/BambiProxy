"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { usePathname, useRouter } from "next/navigation"
import {
  Sun,
  Moon,
  Wallet,
  ChevronDown,
  LayoutDashboard,
  History,
  Settings,
  Shield,
  LogOut,
} from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"
import { NotificationsDropdown } from "@/components/notifications-dropdown"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface HeaderProps {
  user?: { email: string; name: string | null; role: string } | null
  onOpenMobile?: () => void
  sidebarCollapsed?: boolean
  onToggleDesktopSidebar?: () => void
  withLayout?: boolean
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

function formatHeaderEmail(email: string) {
  const [local, domain] = email.split("@")
  if (!domain) return email
  if (local.length > 11) {
    return `${local.slice(0, 11)}... @${domain}`
  }
  return email
}

export function Header({
  user,
  onOpenMobile,
  sidebarCollapsed = false,
  onToggleDesktopSidebar,
  withLayout = false,
}: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [balance, setBalance] = useState<number>(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!user) return
    const loadBalance = () => {
      fetch("/api/user/balance")
        .then((res) => res.json())
        .then((data) => {
          if (data.balance !== undefined) {
            setBalance(data.balance)
          }
        })
        .catch(() => {})
    }
    loadBalance()
    const timer = setInterval(loadBalance, 25000)
    return () => clearInterval(timer)
  }, [user])

  const getSingleInitial = () => {
    const source = (user?.name || user?.email || "U").trim()
    return (source[0] || "U").toUpperCase()
  }

  const getPageTitle = () => {
    if (!pathname) return "Overview"
    if (pathname === "/dashboard") return "Overview"
    if (pathname === "/dashboard/orders") return "Order History"
    if (pathname === "/dashboard/settings") return "Account Settings"
    if (pathname === "/buy") return "Buy Proxies"
    if (pathname === "/buy-emails") return "Purchase Emails"
    if (pathname === "/topup") return "Wallet & Top Up"
    if (pathname === "/settings") return "Settings"
    if (pathname === "/support") return "Help & Support"
    if (pathname.startsWith("/docs")) return "Documentation"
    if (pathname.startsWith("/admin")) return "Admin Console"

    const segments = pathname.split("/").filter(Boolean)
    if (segments.length === 0) return "Overview"
    const lastSegment = segments[segments.length - 1]
    return lastSegment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  const isAdmin = user?.role === "admin" || user?.role === "superadmin"

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-16 z-40 bg-white dark:bg-[#141414] border-b border-slate-200 dark:border-[#22252B] flex items-center justify-between transition-colors">
        {/* LEFT SECTION */}
        <div className="flex items-center h-full min-w-0">
          {/* Mobile (< md): Staggered Menu Trigger + Right Horizontal BAMBI PROXY Logo */}
          <div className="flex md:hidden items-center gap-3 pl-4 pr-2 h-full">
            {onOpenMobile && (
              <button
                type="button"
                onClick={onOpenMobile}
                aria-label="Open navigation menu"
                className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <StaggeredMenuIcon className="h-5 w-5" />
              </button>
            )}
            <BrandLogo size="xs" />
          </div>

          {/* Desktop (>= md) */}
          {withLayout ? (
            <div className="hidden md:flex items-center h-full">
              {sidebarCollapsed ? (
                <>
                  <div className="w-16 h-full border-r border-slate-200 dark:border-[#22252B] flex items-center justify-center shrink-0">
                    <button
                      type="button"
                      onClick={onToggleDesktopSidebar}
                      aria-label="Expand sidebar"
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <StaggeredMenuIcon className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3.5 pl-5">
                    <BrandLogo size="xs" />
                    <span className="h-4 w-px bg-slate-200 dark:bg-[#2A2E37]" />
                    <span className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
                      {getPageTitle()}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-64 h-full border-r border-slate-200 dark:border-[#22252B] px-4 flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={onToggleDesktopSidebar}
                      aria-label="Collapse sidebar"
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    >
                      <StaggeredMenuIcon className="h-5 w-5" />
                    </button>
                    <BrandLogo size="xs" />
                  </div>
                  <div className="pl-6">
                    <span className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
                      {getPageTitle()}
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-4 pl-6 h-full">
              <BrandLogo size="sm" />
              <span className="h-5 w-px bg-slate-200 dark:bg-[#2A2E37]" />
              <span className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {getPageTitle()}
              </span>
            </div>
          )}
        </div>

        {/* RIGHT SECTION: Balance Card + Dark/Light Switch + Notification Icon + Blue Avatar Dropdown */}
        <div className="flex items-center gap-2 sm:gap-2.5 pr-3 sm:pr-6">
          {/* 1. Balance Card */}
          {user && (
            <Link
              href="/topup"
              title="Wallet Balance — Click to Top Up"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#2A2E37] bg-slate-50 dark:bg-[#1C1F26] hover:border-[#0A84FF]/60 px-2.5 sm:px-3.5 h-9 transition-all shrink-0"
            >
              <Wallet className="h-3.5 w-3.5 text-[#0A84FF] shrink-0" />
              <div className="flex flex-col leading-none text-left">
                <span className="hidden sm:block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8A8F98]">
                  Balance
                </span>
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white">
                  KES {balance.toLocaleString()}
                </span>
              </div>
            </Link>
          )}

          {/* 2. Dark & Light Mode Switch */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle dark and light theme"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="h-9 w-9 rounded-xl border border-slate-200 dark:border-[#2A2E37] bg-slate-50 dark:bg-[#1C1F26] hover:bg-slate-100 dark:hover:bg-[#252932] text-slate-600 dark:text-[#D1D5DB] flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#245BDB]" />
              )}
            </button>
          )}

          {/* 3. Notification Icon */}
          {user && <NotificationsDropdown />}

          {/* 4. User Profile Avatar ('D') + Email Dropdown */}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  suppressHydrationWarning
                  className="inline-flex items-center gap-2.5 py-1 pl-1 pr-1 md:pr-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer outline-none shrink-0"
                >
                  <span className="h-9 w-9 rounded-full bg-[#0A84FF] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                    {getSingleInitial()}
                  </span>
                  <span className="hidden md:inline-flex items-center gap-1.5 text-[13.5px] font-medium text-slate-800 dark:text-[#F3F4F6]">
                    <span>{formatHeaderEmail(user.email)}</span>
                    <ChevronDown className="h-4 w-4 text-slate-400 dark:text-[#9CA3AF]" />
                  </span>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-60 rounded-2xl bg-white dark:bg-[#141414] border-slate-200 dark:border-[#262930] p-1.5 shadow-xl"
              >
                <div className="px-3 py-2.5 border-b border-slate-100 dark:border-[#22252B] mb-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {user.name || "Customer"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate mt-0.5">
                    {user.email}
                  </p>
                </div>

                <DropdownMenuItem asChild className="rounded-xl text-xs font-semibold cursor-pointer py-2">
                  <Link href="/dashboard" className="flex items-center gap-2">
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#0A84FF]" />
                    <span>Overview</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="rounded-xl text-xs font-semibold cursor-pointer py-2">
                  <Link href="/topup" className="flex items-center gap-2">
                    <Wallet className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Wallet &amp; Top Up</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="rounded-xl text-xs font-semibold cursor-pointer py-2">
                  <Link href="/dashboard/orders" className="flex items-center gap-2">
                    <History className="h-3.5 w-3.5 text-slate-400" />
                    <span>Order History</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="rounded-xl text-xs font-semibold cursor-pointer py-2">
                  <Link href="/dashboard/settings" className="flex items-center gap-2">
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    <span>Account &amp; SOCKS5 Settings</span>
                  </Link>
                </DropdownMenuItem>

                {isAdmin && (
                  <>
                    <DropdownMenuSeparator className="bg-slate-100 dark:bg-[#22252B]" />
                    <DropdownMenuItem asChild className="rounded-xl text-xs font-semibold cursor-pointer py-2">
                      <Link href="/admin" className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-[#0A84FF]" />
                        <span>Admin Console</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}

                <DropdownMenuSeparator className="bg-slate-100 dark:bg-[#22252B]" />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="rounded-xl text-xs font-semibold text-red-500 focus:text-red-500 cursor-pointer py-2"
                >
                  <LogOut className="h-3.5 w-3.5 mr-2" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </header>

      {/* Spacer when Header is rendered standalone outside DashboardLayoutClient */}
      {!withLayout && <div className="h-16 shrink-0" />}
    </>
  )
}
