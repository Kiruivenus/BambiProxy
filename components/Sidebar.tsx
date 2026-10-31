"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BrandLogo } from "@/components/brand-logo"
import {
  LayoutDashboard,
  Globe,
  Server,
  CreditCard,
  Settings,
  Shield,
  History,
  LogOut,
  BookOpen,
  LifeBuoy,
  Send,
  Ticket,
} from "lucide-react"

interface SidebarProps {
  user: { email: string; name: string; role: string }
  onCloseMobile?: () => void
  collapsed?: boolean
  showTopLogo?: boolean
}

export function Sidebar({
  user,
  onCloseMobile,
  collapsed = false,
  showTopLogo = false,
}: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  const isAdmin = user.role === "admin" || user.role === "superadmin"

  const categories = [
    {
      title: "WORKSPACE",
      items: [
        { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
        { label: "Buy Residential", href: "/buy?category=residential", icon: Globe },
        { label: "Buy Static ISP", href: "/buy?category=static_isp", icon: Server },
        { label: "Wallet & Top Up", href: "/topup", icon: CreditCard },
        { label: "Order History", href: "/dashboard/orders", icon: History },
        { label: "Support Tickets", href: "/dashboard?tab=tickets", icon: Ticket },
        { label: "Account Settings", href: "/dashboard/settings", icon: Settings },
      ],
    },
  ]

  if (isAdmin) {
    categories.push({
      title: "ADMINISTRATION",
      items: [{ label: "Admin Console", href: "/admin", icon: Shield }],
    })
  }

  categories.push({
    title: "RESOURCES",
    items: [
      { label: "Documentation", href: "/docs", icon: BookOpen },
      { label: "Support Center", href: "/support", icon: LifeBuoy },
    ],
  })

  if (collapsed) {
    return (
      <div className="flex h-full w-16 flex-col items-center justify-between border-r border-slate-200 dark:border-[#22252B] bg-white dark:bg-[#0D0E11] py-4 text-slate-900 dark:text-white transition-all">
        <div className="flex flex-col items-center gap-1.5 w-full px-2 overflow-y-auto">
          {categories.flatMap((cat) =>
            cat.items.map((item) => {
              const baseHref = item.href.split("?")[0]
              const isActive =
                pathname === item.href ||
                (item.href === "/dashboard" && pathname === "/dashboard") ||
                (baseHref !== "/dashboard" && baseHref !== "/buy" && pathname === baseHref)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                    isActive
                      ? "bg-[#245BDB] text-white shadow-sm shadow-blue-600/20"
                      : "text-slate-500 hover:bg-slate-100 dark:text-[#9CA3AF] dark:hover:bg-[#191C22] dark:hover:text-white"
                  }`}
                >
                  <item.icon className="h-4.5 w-4.5" />
                </Link>
              )
            })
          )}
        </div>

        <div className="flex flex-col items-center gap-1.5 px-2 pt-3 border-t border-slate-200 dark:border-[#22252B] w-full">
          <a
            href="https://t.me/bambiproxy"
            target="_blank"
            rel="noopener noreferrer"
            title="Telegram Support"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#245BDB] dark:text-[#3B82F6] hover:bg-[#245BDB]/10 transition-colors"
          >
            <Send className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-64 flex-col border-r border-slate-200 dark:border-[#22252B] bg-white dark:bg-[#0D0E11] text-slate-900 dark:text-white z-30">
      {showTopLogo && (
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-[#22252B] shrink-0">
          <BrandLogo size="sm" />
        </div>
      )}

      {/* Link Groups */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {categories.map((cat, catIdx) => (
          <div key={catIdx} className="space-y-1.5">
            <h4 className="text-[10px] font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase px-2.5">
              {cat.title}
            </h4>
            <nav className="space-y-0.5">
              {cat.items.map((item, itemIdx) => {
                const baseHref = item.href.split("?")[0]
                const isActive =
                  pathname === item.href ||
                  (item.href === "/dashboard" && pathname === "/dashboard") ||
                  (baseHref !== "/dashboard" && baseHref !== "/buy" && pathname === baseHref)

                return (
                  <Link
                    key={itemIdx}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-[#245BDB] text-white shadow-sm shadow-blue-600/20"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#191C22] dark:hover:text-white"
                    }`}
                  >
                    <item.icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-400 dark:text-slate-400"}`} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>
        ))}

        {/* Persistent Telegram Entry */}
        <div className="pt-2">
          <a
            href="https://t.me/bambiproxy"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-[#245BDB]/10 border border-[#245BDB]/25 text-[#245BDB] dark:text-[#3B82F6] hover:bg-[#245BDB]/15 transition-colors"
          >
            <Send className="h-3.5 w-3.5 shrink-0" />
            <span>Telegram Support</span>
          </a>
        </div>
      </div>

      {/* Sign Out Footer */}
      <div className="p-3.5 border-t border-slate-200 dark:border-[#22252B]">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
