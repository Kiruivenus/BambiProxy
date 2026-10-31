"use client"

import { useState, useEffect } from "react"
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
  Wallet,
  Send,
  Ticket
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface SidebarProps {
  user: { email: string; name: string; role: string }
  onCloseMobile?: () => void
}

export function Sidebar({ user, onCloseMobile }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [balance, setBalance] = useState<number>(0)

  useEffect(() => {
    fetch("/api/user/balance")
      .then((res) => res.json())
      .then((data) => {
        if (data.balance !== undefined) {
          setBalance(data.balance)
        }
      })
      .catch(() => {})
  }, [])

  const getInitials = (name: string) => {
    if (!name) return "U"
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.substring(0, 2).toUpperCase()
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/")
    router.refresh()
  }

  const categories = [
    {
      title: "WORKSPACE",
      items: [
        { label: "My Proxies", href: "/dashboard", icon: LayoutDashboard },
        { label: "Buy Residential", href: "/buy?category=residential", icon: Globe },
        { label: "Buy Static ISP", href: "/buy?category=static_isp", icon: Server },
      ],
    },
    {
      title: "BILLING & ACCOUNT",
      items: [
        { label: "Wallet & Top Up", href: "/topup", icon: CreditCard },
        { label: "Order History", href: "/dashboard/orders", icon: History },
        { label: "Support Tickets", href: "/dashboard?tab=tickets", icon: Ticket },
        { label: "Account Settings", href: "/dashboard/settings", icon: Settings },
      ],
    },
  ]

  const isAdmin = user.role === "admin" || user.role === "superadmin"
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

  return (
    <div className="flex h-full w-64 flex-col border-r border-slate-200 dark:border-[#181D29] bg-white dark:bg-[#0B0D12] text-slate-900 dark:text-white z-40">
      {/* Brand/Logo Section */}
      <div className="p-5 pb-3 border-b border-slate-100 dark:border-[#181D29]/60">
        <BrandLogo size="sm" />
      </div>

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
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#11151D] dark:hover:text-white"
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

      {/* User Profile Card */}
      <div className="p-4 border-t border-slate-200 dark:border-[#181D29]">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div
              suppressHydrationWarning
              className="flex items-center justify-between text-xs font-semibold bg-slate-50 dark:bg-[#11151D] p-2.5 rounded-xl border border-slate-200 dark:border-[#181D29] hover:border-[#245BDB]/40 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar className="h-7 w-7 bg-[#245BDB] text-white flex items-center justify-center font-bold text-[11px] rounded-full">
                  <AvatarFallback className="bg-[#245BDB] text-white font-extrabold">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="truncate">
                  <p className="font-bold text-slate-900 dark:text-white truncate leading-tight">
                    {user.name || "Customer"}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate leading-none mt-0.5">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-white dark:bg-[#000000] border border-slate-200 dark:border-[#181D29] px-2 py-1 rounded-lg text-[10px] font-extrabold shrink-0">
                <Wallet className="h-3 w-3 text-[#3B82F6]" />
                <span>KES {balance.toLocaleString()}</span>
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <div className="px-3 py-2 border-b border-border/40">
              <p className="text-xs font-bold">{user.name || "Customer"}</p>
              <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
            </div>
            <DropdownMenuItem asChild>
              <Link href="/dashboard">My Proxies</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard/orders">Order History</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/topup">Top Up Wallet</Link>
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin" className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Admin Console
                  </Link>
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-500">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
