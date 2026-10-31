import { getSession } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { ProxyPurchaseForm } from "@/components/proxy-purchase-form"
import { ServicePaused } from "@/components/service-paused"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { normalizeProxyCategory, type Pricing, type ProxyCategory } from "@/lib/types"
import { redirect } from "next/navigation"
import { Globe } from "lucide-react"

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
  const initialCategory: ProxyCategory = normalizeProxyCategory(resolvedParams.category)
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
      <div className="space-y-4 sm:space-y-5 max-w-3xl mx-auto">
        {/* Dashboard-Style Header Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
          <div className="flex items-center gap-3 sm:gap-3.5">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Globe className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                  Bambi Proxy
                </span>
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight leading-snug">
                  Order Proxy Endpoints
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] mt-0.5 leading-relaxed truncate sm:whitespace-normal">
                Choose your proxy category, select an available region, and receive instant credentials upon payment.
              </p>
            </div>
          </div>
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
