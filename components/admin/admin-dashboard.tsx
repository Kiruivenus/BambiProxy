"use client"

import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProxyManagement } from "@/components/admin/proxy-management"
import { PricingManagement } from "@/components/admin/pricing-management"
import { OrderManagement } from "@/components/admin/order-management"
import { UserManagement } from "@/components/admin/user-management"
import { EmailManagement } from "@/components/admin/email-management"
import { SupportSettings } from "@/components/admin/support-settings"
import { Analytics } from "@/components/admin/analytics"
import { PlatformSettingsForm } from "@/components/admin/platform-settings-form"
import { PaymentManagement } from "@/components/admin/payment-management"
import { LtcManagement } from "@/components/admin/ltc-management"
import { TicketManagement } from "@/components/admin/ticket-management"
import {
  Server,
  DollarSign,
  Receipt,
  Users,
  Mail,
  MessageCircle,
  BarChart3,
  Settings,
  CreditCard,
  Coins,
  LifeBuoy,
} from "lucide-react"
import type { PlatformSettings } from "@/app/admin/platform-actions"

interface AdminDashboardProps {
  platformSettings: PlatformSettings
}

const triggerClass =
  "shrink-0 flex items-center gap-1.5 py-1.5 px-2.5 sm:py-2 sm:px-3 text-xs font-semibold sm:font-bold rounded-lg sm:rounded-xl transition-all select-none cursor-pointer border border-slate-200/80 dark:border-[#22252C] bg-slate-100 hover:bg-slate-200 dark:bg-[#121418] dark:hover:bg-[#1A1D24] text-slate-700 dark:text-zinc-300 data-[state=active]:bg-[#245BDB] data-[state=active]:text-white data-[state=active]:border-[#245BDB] dark:data-[state=active]:bg-[#245BDB] dark:data-[state=active]:text-white dark:data-[state=active]:border-[#245BDB] data-[state=active]:hover:bg-[#1d4bb8] dark:data-[state=active]:hover:bg-[#1d4bb8] data-[state=active]:shadow-sm focus-visible:outline-none"

export function AdminDashboard({ platformSettings }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<string>("analytics")
  const [pendingLtcCount, setPendingLtcCount] = useState<number>(0)
  const [openTicketsCount, setOpenTicketsCount] = useState<number>(0)

  const fetchPendingLtc = async () => {
    try {
      const res = await fetch("/api/admin/ltc")
      if (res.ok) {
        const data = await res.json()
        if (data.success && typeof data.pendingCount === "number") {
          setPendingLtcCount(data.pendingCount)
        } else if (Array.isArray(data.payments)) {
          const count = data.payments.filter(
            (p: any) => p.status === "pending_verification" || p.status === "pending"
          ).length
          setPendingLtcCount(count)
        }
      }
    } catch {}
  }

  const fetchOpenTickets = async () => {
    try {
      const res = await fetch("/api/admin/tickets")
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.tickets)) {
          const count = data.tickets.filter(
            (t: any) => t.status === "open" || t.status === "in_progress"
          ).length
          setOpenTicketsCount(count)
        }
      }
    } catch {}
  }

  useEffect(() => {
    fetchPendingLtc()
    fetchOpenTickets()
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return
      fetchPendingLtc()
      fetchOpenTickets()
    }, 20000)

    const handleLtcUpdate = () => fetchPendingLtc()
    const handleTicketUpdate = () => fetchOpenTickets()
    window.addEventListener("ltc-updated", handleLtcUpdate)
    window.addEventListener("tickets-updated", handleTicketUpdate)
    return () => {
      clearInterval(interval)
      window.removeEventListener("ltc-updated", handleLtcUpdate)
      window.removeEventListener("tickets-updated", handleTicketUpdate)
    }
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "")
      const validTabs = [
        "analytics",
        "proxies",
        "pricing",
        "orders",
        "payments",
        "ltc",
        "tickets",
        "users",
        "emails",
        "support",
        "platform",
      ]
      if (hash && validTabs.includes(hash)) {
        setActiveTab(hash)
        return
      }
      const saved = localStorage.getItem("bambi_admin_tab")
      if (saved && validTabs.includes(saved)) {
        setActiveTab(saved)
      }
    }
  }, [])

  const handleTabChange = (val: string) => {
    setActiveTab(val)
    try {
      localStorage.setItem("bambi_admin_tab", val)
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `#${val}`)
      }
    } catch {}
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full gap-0">
      {/* Sticky Admin Sub-Navigation attached directly below the fixed header */}
      <div className="sticky top-16 z-30 w-full bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200 dark:border-[#22252B] px-3 sm:px-5 md:px-6 py-2 sm:py-2.5 transition-colors">
        <TabsList className="flex flex-wrap items-center gap-1.5 sm:gap-2 h-auto w-full bg-transparent p-0 border-0 justify-start">
          <TabsTrigger value="analytics" className={triggerClass}>
            <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="proxies" className={triggerClass}>
            <Server className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Proxies</span>
          </TabsTrigger>
          <TabsTrigger value="pricing" className={triggerClass}>
            <DollarSign className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Pricing</span>
          </TabsTrigger>
          <TabsTrigger value="orders" className={triggerClass}>
            <Receipt className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Orders</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className={triggerClass}>
            <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>M-Pesa</span>
          </TabsTrigger>
          <TabsTrigger value="ltc" className={triggerClass}>
            <Coins className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>LTC Crypto</span>
            {pendingLtcCount > 0 && (
              <span className="ml-1 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-black bg-amber-500 text-black rounded-full min-w-[18px] h-[18px] animate-pulse shadow-sm">
                {pendingLtcCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="tickets" className={triggerClass}>
            <LifeBuoy className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Tickets</span>
            {openTicketsCount > 0 && (
              <span className="ml-1 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-black bg-blue-500 text-white rounded-full min-w-[18px] h-[18px] animate-pulse shadow-sm">
                {openTicketsCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="users" className={triggerClass}>
            <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Users</span>
          </TabsTrigger>
          <TabsTrigger value="emails" className={triggerClass}>
            <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Emails</span>
          </TabsTrigger>
          <TabsTrigger value="support" className={triggerClass}>
            <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Contacts</span>
          </TabsTrigger>
          <TabsTrigger value="platform" className={triggerClass}>
            <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Settings</span>
          </TabsTrigger>
        </TabsList>
      </div>

      <main className="w-full px-3 sm:px-5 md:px-6 pt-5 sm:pt-6 pb-12 transition-all">
        <TabsContent value="analytics" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <Analytics />
        </TabsContent>

        <TabsContent value="proxies" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <ProxyManagement />
        </TabsContent>

        <TabsContent value="pricing" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <PricingManagement />
        </TabsContent>

        <TabsContent value="orders" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <OrderManagement />
        </TabsContent>

        <TabsContent value="payments" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <PaymentManagement />
        </TabsContent>

        <TabsContent value="ltc" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <LtcManagement />
        </TabsContent>

        <TabsContent value="tickets" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <TicketManagement />
        </TabsContent>

        <TabsContent value="users" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <UserManagement />
        </TabsContent>

        <TabsContent value="emails" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <EmailManagement />
        </TabsContent>

        <TabsContent value="support" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <SupportSettings />
        </TabsContent>

        <TabsContent value="platform" forceMount className="mt-0 focus-visible:outline-none data-[state=inactive]:hidden">
          <PlatformSettingsForm initialSettings={platformSettings} />
        </TabsContent>
      </main>
    </Tabs>
  )
}
