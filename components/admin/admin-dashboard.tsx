"use client"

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
  "shrink-0 sm:shrink flex-none sm:flex-1 min-w-fit sm:min-w-[105px] gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-3 text-xs font-bold rounded-xl data-[state=active]:bg-[#245BDB] data-[state=active]:text-white transition-all text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer whitespace-nowrap select-none"

export function AdminDashboard({ platformSettings }: AdminDashboardProps) {
  return (
    <Tabs defaultValue="analytics" className="w-full">
      <TabsList className="flex items-center lg:flex-wrap overflow-x-auto no-scrollbar scrollbar-none h-auto w-full justify-start gap-1 bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] p-1.5 rounded-2xl mb-6 sm:mb-8">
        <TabsTrigger value="analytics" className={triggerClass}>
          <BarChart3 className="h-4 w-4" />
          <span>Analytics</span>
        </TabsTrigger>
        <TabsTrigger value="proxies" className={triggerClass}>
          <Server className="h-4 w-4" />
          <span>Proxies</span>
        </TabsTrigger>
        <TabsTrigger value="pricing" className={triggerClass}>
          <DollarSign className="h-4 w-4" />
          <span>Pricing</span>
        </TabsTrigger>
        <TabsTrigger value="orders" className={triggerClass}>
          <Receipt className="h-4 w-4" />
          <span>Orders</span>
        </TabsTrigger>
        <TabsTrigger value="payments" className={triggerClass}>
          <CreditCard className="h-4 w-4" />
          <span>M-Pesa</span>
        </TabsTrigger>
        <TabsTrigger value="ltc" className={triggerClass}>
          <Coins className="h-4 w-4" />
          <span>LTC Crypto</span>
        </TabsTrigger>
        <TabsTrigger value="tickets" className={triggerClass}>
          <LifeBuoy className="h-4 w-4" />
          <span>Tickets</span>
        </TabsTrigger>
        <TabsTrigger value="users" className={triggerClass}>
          <Users className="h-4 w-4" />
          <span>Users</span>
        </TabsTrigger>
        <TabsTrigger value="emails" className={triggerClass}>
          <Mail className="h-4 w-4" />
          <span>Emails</span>
        </TabsTrigger>
        <TabsTrigger value="support" className={triggerClass}>
          <MessageCircle className="h-4 w-4" />
          <span>Contacts</span>
        </TabsTrigger>
        <TabsTrigger value="platform" className={triggerClass}>
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="analytics" className="mt-6">
        <Analytics />
      </TabsContent>

      <TabsContent value="proxies" className="mt-6">
        <ProxyManagement />
      </TabsContent>

      <TabsContent value="pricing" className="mt-6">
        <PricingManagement />
      </TabsContent>

      <TabsContent value="orders" className="mt-6">
        <OrderManagement />
      </TabsContent>

      <TabsContent value="payments" className="mt-6">
        <PaymentManagement />
      </TabsContent>

      <TabsContent value="ltc" className="mt-6">
        <LtcManagement />
      </TabsContent>

      <TabsContent value="tickets" className="mt-6">
        <TicketManagement />
      </TabsContent>

      <TabsContent value="users" className="mt-6">
        <UserManagement />
      </TabsContent>

      <TabsContent value="emails" className="mt-6">
        <EmailManagement />
      </TabsContent>

      <TabsContent value="support" className="mt-6">
        <SupportSettings />
      </TabsContent>

      <TabsContent value="platform" className="mt-6">
        <PlatformSettingsForm initialSettings={platformSettings} />
      </TabsContent>
    </Tabs>
  )
}
