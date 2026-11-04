"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import { DollarSign, ShoppingCart, TrendingUp, Globe, Users, UserCheck, Clock, PackageCheck } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface AnalyticsData {
    summary: {
        proxiesSoldToday: number
        revenueToday: number
        totalRevenue: number
    }
    usersStats?: {
        total: number
        today: number
        week: number
    }
    ordersStats?: {
        total: number
        today: number
        week: number
    }
    chartData: {
        name: string
        proxies: number
        emails: number
    }[]
    topCountries: {
        name: string
        value: number
    }[]
}

export function Analytics() {
    const [data, setData] = useState<AnalyticsData | null>(() => getAdminCache("analytics", null))
    const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("analytics"))
    const [error, setError] = useState<string | null>(null)

    const fetchAnalytics = useCallback(async (silent = true) => {
        try {
            const res = await fetch("/api/admin/analytics", { cache: "no-store" })
            const json = await res.json()
            if (!res.ok) {
                throw new Error(json.error || "Failed to fetch analytics")
            }
            setData(json)
            setAdminCache("analytics", json)
            setError(null)
        } catch (err: any) {
            console.error("Analytics fetch error:", err)
            // Only show full error screen if there is no cached data to display
            if (!data) {
                setError(err.message)
            }
        } finally {
            setLoading(false)
        }
    }, [data])

    useEffect(() => {
        fetchAnalytics(true)
    }, [fetchAnalytics])

    const { isRefreshing, lastUpdated, refresh } = useAdminPolling(fetchAnalytics, {
        intervalMs: 20000,
        enabled: true,
    })

    if (loading && !data) {
        return (
            <div className="flex h-[350px] items-center justify-center">
                <PageLoader message="Calculating real-time analytics..." size="md" variant="brand" className="min-h-0 py-0" />
            </div>
        )
    }

    if (error && !data) {
        return (
            <div className="flex h-[400px] flex-col items-center justify-center gap-4 text-center">
                <div className="rounded-full bg-destructive/10 p-4">
                    <Globe className="h-12 w-12 text-destructive" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-destructive">Error Loading Analytics</h2>
                    <p className="text-muted-foreground mt-2">{error}</p>
                </div>
            </div>
        )
    }

    if (!data) return null

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Header Status Bar with Live Sync Indicator */}
            <div className="flex items-center justify-between pb-1">
                <div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Platform Analytics</h2>
                    <p className="text-xs text-muted-foreground">Live real-time revenue, registration, and order metrics</p>
                </div>
                <SyncIndicator
                    isRefreshing={isRefreshing}
                    onRefresh={refresh}
                    lastUpdated={lastUpdated}
                />
            </div>

            {/* 1. Top Metrics Row: Proxies Sold Today, Profit Today, Lifetime Profit */}
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Proxies Sold Today</CardTitle>
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-xl sm:text-2xl font-bold">{data.summary.proxiesSoldToday}</div>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">Completed paid orders today</p>
                    </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Profit Today</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-xl sm:text-2xl font-bold">KES {data.summary.revenueToday.toLocaleString()}</div>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">Combined proxy & email revenue</p>
                    </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black sm:col-span-2 lg:col-span-1">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Total Lifetime Profit</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-xl sm:text-2xl font-bold">KES {data.summary.totalRevenue.toLocaleString()}</div>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">Total platform revenue</p>
                    </CardContent>
                </Card>
            </div>

            {/* 2. Sales Trend & Top Selling Areas Charts */}
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
                    <CardHeader className="p-4 sm:p-6 pb-2">
                        <CardTitle className="text-sm sm:text-base">Sales Trend</CardTitle>
                        <CardDescription className="text-xs">Daily proxies and email sales (Last 7 Days)</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[260px] sm:h-[300px] p-2 sm:p-6 pt-0 sm:pt-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.chartData}>
                                <defs>
                                    <linearGradient id="colorProxies" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                                <XAxis dataKey="name" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #333", borderRadius: "8px" }}
                                    itemStyle={{ color: "#3b82f6" }}
                                />
                                <Area type="monotone" dataKey="proxies" stroke="#3b82f6" fillOpacity={1} fill="url(#colorProxies)" />
                                <Area type="monotone" dataKey="emails" stroke="#10b981" fillOpacity={0.5} fill="#10b981" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
                    <CardHeader className="p-4 sm:p-6 pb-2">
                        <CardTitle className="text-sm sm:text-base">Top Selling Areas</CardTitle>
                        <CardDescription className="text-xs">Proxy demand by country</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[260px] sm:h-[300px] p-2 sm:p-6 pt-0 sm:pt-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data.topCountries} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#333" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" stroke="#666" fontSize={12} tickLine={false} axisLine={false} width={80} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #333", borderRadius: "8px" }}
                                />
                                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* 3. Horizontal Card: User Registrations (Total, Today, This Week) - Below Charts */}
            <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black overflow-hidden shadow-sm">
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-100 dark:border-[#181D29] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                            <Users className="h-4 w-4" />
                        </div>
                        <div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100">User Registrations</h3>
                            <p className="text-[11px] text-muted-foreground hidden sm:block">Customer account growth and acquisition rate</p>
                        </div>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full">
                        Registered Accounts
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-[#181D29]">
                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                            <Users className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Users</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.usersStats?.total?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">All registered accounts</p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                            <UserCheck className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">Users Registered Today</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.usersStats?.today?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Joined since 00:00</p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                            <TrendingUp className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">Users Registered This Week</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.usersStats?.week?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Joined past 7 days</p>
                        </div>
                    </div>
                </div>
            </Card>

            {/* 4. Horizontal Card: Order Activity (Total Orders Made, Today's Orders, This Week's Orders) - Below Charts */}
            <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black overflow-hidden shadow-sm">
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-100 dark:border-[#181D29] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                            <ShoppingCart className="h-4 w-4" />
                        </div>
                        <div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100">Order Volume</h3>
                            <p className="text-[11px] text-muted-foreground hidden sm:block">Proxy and custom email order tracking</p>
                        </div>
                    </div>
                    <span className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                        Proxies & Emails
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-[#181D29]">
                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                            <ShoppingCart className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Orders Made</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.ordersStats?.total?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">All-time orders created</p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
                            <Clock className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">Today's Orders</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.ordersStats?.today?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Created today since 00:00</p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-center gap-3.5">
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                            <PackageCheck className="h-5 w-5 sm:h-5 sm:w-5" />
                        </div>
                        <div>
                            <p className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">This Week's Orders</p>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                {data.ordersStats?.week?.toLocaleString() ?? 0}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Created past 7 days</p>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}
