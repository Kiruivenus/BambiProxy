"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BrandLogo } from "@/components/brand-logo"
import {
  Globe,
  Server,
  Wallet,
  ReceiptText,
  CircleUser,
  Shield,
  LogOut,
  BookOpen,
  LifeBuoy,
  Send,
  Ticket,
  Bell,
  ChevronUp,
  X,
  HelpCircle,
  FileText,
} from "lucide-react"

interface SidebarProps {
  user: { email: string; name: string; role: string }
  onClose?: () => void
  onCloseMobile?: () => void
  collapsed?: boolean
}

function OverviewHouseIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 10.2C4 9.35 4.4 8.55 5.08 8.04L10.38 4.06C11.34 3.34 12.66 3.34 13.62 4.06L18.92 8.04C19.6 8.55 20 9.35 20 10.2V18.2C20 19.75 18.75 21 17.2 21H6.8C5.25 21 4 19.75 4 18.2V10.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 17.2H15.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ProxyHouseWifiIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 10.4C4 9.5 4.42 8.66 5.14 8.13L10.44 4.22C11.37 3.53 12.63 3.53 13.56 4.22L18.86 8.13C19.58 8.66 20 9.5 20 10.4V17.5C20 19.16 18.66 20.5 17 20.5H15.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 14.5V17.5C4 19.16 5.34 20.5 7 20.5H8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M9.2 15.8C10.75 14.35 13.25 14.35 14.8 15.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M10.8 18.2C11.48 17.58 12.52 17.58 13.2 18.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="12" cy="20.2" r="0.9" fill="currentColor" />
    </svg>
  )
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
    </svg>
  )
}

export function Sidebar({
  user,
  onClose,
  onCloseMobile,
  collapsed = false,
}: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [proxiesExpanded, setProxiesExpanded] = useState(true)

  const handleClose = () => {
    onClose?.()
    onCloseMobile?.()
  }

  const handleLogout = async () => {
    handleClose()
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  const isAdmin = user.role === "admin" || user.role === "superadmin"

  const proxySubItems = [
    {
      label: "FB Marketplace",
      shortLabel: "FB",
      href: "/buy?category=fb_marketplace",
      dotColor: "bg-[#1877F2]",
      icon: FacebookIcon,
    },
    {
      label: "Premium Residential",
      shortLabel: "RES",
      href: "/buy?category=residential",
      dotColor: "bg-[#52C41A]",
      icon: Globe,
    },
    {
      label: "Static ISP Proxies",
      shortLabel: "ISP",
      href: "/buy?category=static_isp",
      dotColor: "bg-[#FFC82C]",
      icon: Server,
    },
  ]

  const manageItems = [
    { label: "Order History", href: "/dashboard/orders", icon: ReceiptText },
    { label: "Support Tickets", href: "/dashboard?tab=tickets", icon: Ticket },
    { label: "Proxy Wallet", href: "/dashboard/wallet", icon: Wallet },
    { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
    { label: "My Account", href: "/dashboard/settings", icon: CircleUser },
    ...(isAdmin ? [{ label: "Admin Console", href: "/admin", icon: Shield }] : []),
  ]

  const otherItems = [
    { label: "FAQ & Rules", href: "/docs/faq", icon: HelpCircle },
    { label: "Refund Policy", href: "/refund-policy", icon: Shield },
    { label: "Terms & Policies", href: "/terms", icon: FileText },
    { label: "Documentation", href: "/docs", icon: BookOpen },
    { label: "Support Center", href: "/support", icon: LifeBuoy },
  ]

  const isOverviewActive = pathname === "/dashboard"
  const isBuyActive = pathname === "/buy"

  // DESKTOP VISIBLE ICON RAIL (64px wide, always visible on desktop)
  if (collapsed) {
    return (
      <div className="no-scrollbar flex h-full w-16 flex-col items-center justify-between border-r border-slate-200 dark:border-[#22252B] bg-white dark:bg-black py-3 text-slate-900 dark:text-white select-none overflow-hidden">
        <div className="no-scrollbar flex flex-col items-center gap-1 w-full px-2 overflow-y-auto overflow-x-hidden">
          {/* Overview Icon */}
          <Link
            href="/dashboard"
            title="Overview"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all shrink-0 ${
              isOverviewActive
                ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200/90 dark:bg-zinc-900 dark:text-white dark:ring-[#323640]"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
            }`}
          >
            <OverviewHouseIcon className="h-5 w-5" />
          </Link>

          {/* Section Divider */}
          <div className="w-8 h-px bg-slate-200 dark:bg-zinc-800 my-1.5 shrink-0" />

          {/* Proxies Main Icon + Sub-Items */}
          <Link
            href="/buy"
            title="Proxies Store"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all shrink-0 ${
              isBuyActive
                ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200/90 dark:bg-zinc-900 dark:text-white dark:ring-[#323640]"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
            }`}
          >
            <ProxyHouseWifiIcon className="h-5 w-5" />
          </Link>

          {proxySubItems.map((sub) => (
            <Link
              key={sub.href}
              href={sub.href}
              title={sub.label}
              className="relative flex h-9 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white transition-all shrink-0"
            >
              <sub.icon className="h-[18px] w-[18px]" />
              <span
                className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-[1.5px] ${sub.dotColor}`}
              />
            </Link>
          ))}

          {/* Section Divider */}
          <div className="w-8 h-px bg-slate-200 dark:bg-zinc-800 my-1.5 shrink-0" />

          {/* Manage Section Icons */}
          {manageItems.map((item) => {
            const baseHref = item.href.split("?")[0]
            const isWallet = item.href.includes("wallet") || item.href === "/topup"
            const isActive =
              pathname === item.href ||
              (baseHref !== "/dashboard" && pathname === baseHref) ||
              (isWallet && (pathname === "/topup" || pathname?.startsWith("/dashboard/wallet")))

            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all shrink-0 ${
                  isActive
                    ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200/90 dark:bg-zinc-900 dark:text-white dark:ring-[#323640]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
                }`}
              >
                <item.icon className="h-[19px] w-[19px] stroke-[1.8]" />
              </Link>
            )
          })}

          {/* Section Divider */}
          <div className="w-8 h-px bg-slate-200 dark:bg-zinc-800 my-1.5 shrink-0" />

          {/* Other Section Icons */}
          {otherItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/docs" && pathname?.startsWith(`${item.href}/`))
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all shrink-0 ${
                  isActive
                    ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200/90 dark:bg-zinc-900 dark:text-white dark:ring-[#323640]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
                }`}
              >
                <item.icon className="h-[19px] w-[19px] stroke-[1.8]" />
              </Link>
            )
          })}
        </div>

        {/* Bottom Rail Actions */}
        <div className="flex flex-col items-center gap-1.5 px-2 pt-2.5 border-t border-slate-200 dark:border-[#24272F] w-full shrink-0">
          <a
            href="https://t.me/bambiproxy"
            target="_blank"
            rel="noopener noreferrer"
            title="Telegram Support"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#0A84FF] hover:bg-[#0A84FF]/10 transition-colors"
          >
            <Send className="h-[18px] w-[18px]" />
          </a>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-500/10 dark:text-[#9CA3AF] dark:hover:text-red-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    )
  }

  // EXPANDED TOGGLED DRAWER (100% width on smartphone, 300px slide-over drawer on desktop)
  return (
    <div className="flex h-full w-full flex-col bg-white dark:bg-black md:border-r md:border-slate-200 dark:md:border-[#262930] text-slate-900 dark:text-white shadow-2xl select-none">
      {/* Top Drawer Header: Brand Logo on Left + Close Menu Button X on Right */}
      <div className="h-16 px-5 flex items-center justify-between shrink-0">
        <div onClick={handleClose}>
          <BrandLogo size="md" />
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close menu"
          className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-[#E5E7EB] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5 stroke-[2]" />
        </button>
      </div>

      {/* Scrollable Navigation Body */}
      <div className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-4 pt-2 pb-5 space-y-6">
        {/* Top Overview Highlight Pill */}
        <div>
          <Link
            href="/dashboard"
            onClick={handleClose}
            className={`flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all border ${
              isOverviewActive
                ? "bg-slate-100 border-slate-200/90 text-slate-900 dark:bg-zinc-900 dark:border-[#31343D] dark:text-white shadow-xs"
                : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
            }`}
          >
            <OverviewHouseIcon className="h-4.5 w-4.5 shrink-0" />
            <span>Overview</span>
          </Link>
        </div>

        {/* PROXIES Section with Expandable Accordion & Colored Square Dots */}
        <div className="space-y-1">
          <h4 className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-[#7E8490] uppercase px-2.5">
            PROXIES
          </h4>

          <div>
            <button
              type="button"
              onClick={() => setProxiesExpanded((prev) => !prev)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                isBuyActive
                  ? "text-slate-900 dark:text-white bg-slate-100/70 dark:bg-zinc-900"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <ProxyHouseWifiIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Residential &amp; ISP</span>
              </span>
              <ChevronUp
                className={`h-3.5 w-3.5 text-slate-400 dark:text-[#9CA3AF] transition-transform duration-200 ${
                  proxiesExpanded ? "" : "rotate-180"
                }`}
              />
            </button>

            {proxiesExpanded && (
              <div className="ml-5 pl-4 border-l-2 border-slate-200 dark:border-[#2A2D35] space-y-0.5 mt-1">
                {proxySubItems.map((sub) => (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    onClick={handleClose}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-[#9CA3AF] dark:hover:text-white dark:hover:bg-zinc-900 transition-colors"
                  >
                    <span>{sub.label}</span>
                    <span className={`h-1.5 w-1.5 rounded-[2px] ${sub.dotColor} shrink-0`} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* MANAGE Section */}
        <div className="space-y-1">
          <h4 className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-[#7E8490] uppercase px-2.5">
            MANAGE
          </h4>
          <nav className="space-y-0.5">
            {manageItems.map((item) => {
              const baseHref = item.href.split("?")[0]
              const isWallet = item.href.includes("wallet") || item.href === "/topup"
              const isActive =
                pathname === item.href ||
                (baseHref !== "/dashboard" && pathname === baseHref) ||
                (isWallet && (pathname === "/topup" || pathname?.startsWith("/dashboard/wallet")))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleClose}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                    isActive
                      ? "bg-slate-100 text-slate-900 font-semibold dark:bg-zinc-900 dark:text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
                  }`}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0 stroke-[1.75]" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* POLICIES & DOCS Section */}
        <div className="space-y-1">
          <h4 className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-[#7E8490] uppercase px-2.5">
            POLICIES &amp; DOCS
          </h4>
          <nav className="space-y-0.5">
            {otherItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/docs" && pathname?.startsWith(`${item.href}/`))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleClose}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                    isActive
                      ? "bg-slate-100 text-slate-900 font-semibold dark:bg-zinc-900 dark:text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:bg-zinc-900 dark:hover:text-white"
                  }`}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0 stroke-[1.75]" />
                  <span>{item.label}</span>
                </Link>
              )
            })}

            <a
              href="https://t.me/bambiproxy"
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-[14px] font-medium text-[#0A84FF] hover:bg-[#0A84FF]/10 transition-colors"
            >
              <Send className="h-5 w-5 shrink-0 stroke-[1.75]" />
              <span>Telegram Support</span>
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-600 hover:text-red-500 hover:bg-red-500/10 dark:text-[#9CA3AF] dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="h-5 w-5 shrink-0 stroke-[1.75]" />
              <span>Sign Out</span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  )
}
