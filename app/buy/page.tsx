import { getSession } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { ProxyPurchaseForm } from "@/components/proxy-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { normalizeProxyCategory, type Pricing, type ProxyCategory } from "@/lib/types"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Order Proxies | Bambi Proxy Marketplace",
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
  const initialCategory: ProxyCategory = resolvedParams.category
    ? normalizeProxyCategory(resolvedParams.category)
    : "fb_marketplace"
  const initialCountry = resolvedParams.country || ""

  const pricingDocs = await db.collection<Pricing>("pricing").find({ isEnabled: { $ne: false } }).toArray()

  const pricingData = pricingDocs.map((p) => ({
    country: p.country,
    countryCode: p.countryCode || "",
    daily: p.daily || p.priceKES || 0,
    category: normalizeProxyCategory(p.category),
    durationDays: p.durationDays || (p.category === "static_isp" ? 30 : 1),
  }))

  const user = {
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
  }

  return (
    <DashboardLayoutClient user={user}>
      <div className="space-y-4 sm:space-y-5 w-full">
        <div>
          {platformSettings.disableProxyPurchase ? (
            <ServicePaused serviceName="Proxy Purchase" />
          ) : (
            <ProxyPurchaseForm
              pricing={pricingData}
              userId={session.user._id.toString()}
              initialCategory={initialCategory}
              initialCountry={initialCountry}
              kesToUsdRate={platformSettings.kesToUsdRate || 130}
            />
          )}
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
