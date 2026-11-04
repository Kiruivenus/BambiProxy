import { getSession } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { ProxyPurchaseForm } from "@/components/proxy-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { normalizeProxyCategory, type Pricing, type ProxyCategory } from "@/lib/types"
import {
  DEFAULT_RESIDENTIAL_IP_PACKAGES,
  DEFAULT_STATIC_ISP_GB_PACKAGES,
  DEFAULT_FB_MARKETPLACE_PACKAGES,
  type ProxyPackage,
} from "@/lib/proxy-packages-data"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Order Proxies Online | Instant M-Pesa & Crypto Checkout | Bambi Proxy",
  description:
    "Instant automated proxy provisioning. Purchase clean Facebook Marketplace, Dedicated Residential, and Static ISP proxies with automated M-Pesa STK push and crypto payments.",
  keywords: [
    "buy proxies",
    "order proxies",
    "buy proxies mpesa",
    "buy facebook marketplace proxy",
    "buy residential proxy online",
    "bambi proxy buy",
  ],
  alternates: { canonical: "https://bambiproxy.com/buy" },
  openGraph: {
    title: "Order Proxies Online | Bambi Proxy",
    description: "Instant proxy provisioning with automated M-Pesa checkout.",
    url: "https://bambiproxy.com/buy",
    type: "website",
  },
}

interface BuyPageProps {
  searchParams?:
    | Promise<{ category?: string; country?: string; packageId?: string }>
    | { category?: string; country?: string; packageId?: string }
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
    : "residential"
  const initialCountry = resolvedParams.country || ""
  const initialPackageId = resolvedParams.packageId || ""

  const [pricingDocs, rawPackageDocs] = await Promise.all([
    db.collection<Pricing>("pricing").find({ isEnabled: { $ne: false } }).toArray(),
    db.collection<ProxyPackage>("proxy_packages").find({ isEnabled: { $ne: false } }).sort({ sortOrder: 1, totalUsd: 1 }).toArray(),
  ])

  let packageDocs: ProxyPackage[] = rawPackageDocs
  if (packageDocs.length === 0) {
    const defaults = [
      ...DEFAULT_RESIDENTIAL_IP_PACKAGES,
      ...DEFAULT_STATIC_ISP_GB_PACKAGES,
      ...DEFAULT_FB_MARKETPLACE_PACKAGES,
    ]
    try {
      await db.collection("proxy_packages").insertMany(
        defaults.map((p) => {
          const { _id, ...rest } = p as any
          return { ...rest, createdAt: new Date(), updatedAt: new Date() }
        })
      )
    } catch {}
    packageDocs = defaults
  } else if (!packageDocs.some((p) => p.category === "fb_marketplace")) {
    try {
      await db.collection("proxy_packages").insertMany(
        DEFAULT_FB_MARKETPLACE_PACKAGES.map((p) => {
          const { _id, ...rest } = p as any
          return { ...rest, createdAt: new Date(), updatedAt: new Date() }
        })
      )
      packageDocs = [...packageDocs, ...DEFAULT_FB_MARKETPLACE_PACKAGES]
    } catch {}
  }

  const initialPackages = packageDocs.map((p) => ({
    ...p,
    id: p._id ? String(p._id) : p.packageId,
    totalKes: p.totalKes || Math.round(p.totalUsd * (platformSettings.kesToUsdRate || 130)),
  }))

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
              initialPackages={initialPackages}
              userId={session.user._id.toString()}
              initialCategory={initialCategory}
              initialCountry={initialCountry}
              initialPackageId={initialPackageId}
              kesToUsdRate={platformSettings.kesToUsdRate || 130}
            />
          )}
        </div>
      </div>
    </DashboardLayoutClient>
  )
}
