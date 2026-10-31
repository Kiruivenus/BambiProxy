import { getSession } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { ProxyPurchaseForm } from "@/components/proxy-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import type { Pricing, ProxyCategory } from "@/lib/types"
import { redirect } from "next/navigation"
import { Globe, Layers, Server } from "lucide-react"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Order Proxies | BAMBI PROXY Marketplace",
  description: "Purchase premium residential proxies and dedicated static ISP proxies with instant automated delivery.",
}

interface BuyPageProps {
  searchParams?: Promise<{ category?: string; country?: string }> | { category?: string; country?: string }
}

export default async function BuyPage(props: BuyPageProps) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  const [platformSettings, db] = await Promise.all([
    getPlatformSettings(),
    getDb(),
  ])

  // Maintenance mode redirect for non-admins
  if (
    platformSettings.maintenanceMode &&
    session.user.role !== "admin" &&
    session.user.role !== "superadmin"
  ) {
    redirect("/maintenance")
  }

  // Handle promise searchParams in Next.js 15+ safely
  const resolvedParams = props.searchParams instanceof Promise ? await props.searchParams : props.searchParams || {}
  const initialCategory: ProxyCategory = resolvedParams.category === "static_isp" ? "static_isp" : "residential"
  const initialCountry = resolvedParams.country || ""

  const pricingDocs = await db.collection<Pricing>("pricing").find({ isEnabled: { $ne: false } }).toArray()

  const pricingData = pricingDocs.map((p) => ({
    country: p.country,
    countryCode: p.countryCode || "",
    daily: p.daily || p.priceKES || 0,
    category: (p.category || "residential") as ProxyCategory,
    durationDays: p.durationDays || (p.category === "static_isp" ? 30 : 1),
  }))

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="space-y-6 max-w-2xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col items-center gap-2 mb-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-[#245BDB] dark:text-blue-400 border border-blue-500/20 text-xs font-semibold">
            <Globe className="h-3.5 w-3.5 text-[#245BDB]" />
            <span>Official BAMBI PROXY Store</span>
          </div>
          <h1 className="font-sans font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            Order Proxy Endpoints
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-md">
            Choose your proxy category, select an available region, and receive instant credentials upon payment.
          </p>
        </div>

        <div>
          {platformSettings.disableProxyPurchase ? (
            <ServicePaused serviceName="Proxy Purchase" />
          ) : (
            <ProxyPurchaseForm
              pricing={pricingData}
              userId={session.user._id.toString()}
              initialCategory={initialCategory}
              initialCountry={initialCountry}
              ltcAddress={platformSettings.ltcAddress || "ltc1q9bambi...default"}
              kesToUsdRate={platformSettings.kesToUsdRate || 130}
            />
          )}
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
