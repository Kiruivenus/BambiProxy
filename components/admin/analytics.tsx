"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import { DollarSign, ShoppingCart, TrendingUp, Loader2, Globe } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"

interface AnalyticsData {
    summary: {
        proxiesSoldToday: number
        revenueToday: number
        totalRevenue: number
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
    const [data, setData] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetch("/api/admin/analytics")
            .then(async (res) => {
                const data = await res.json()
                if (!res.ok) {
                    throw new Error(data.error || "Failed to fetch analytics")
                }
                return data
            })
            .then((data) => {
                setData(data)
                setLoading(false)
            })
            .catch((err) => {
                console.error("Analytics fetch error:", err)
                setError(err.message)
                setLoading(false)
            })
    }, [])

    if (loading) {
        return (
            <div className="flex h-[350px] items-center justify-center">
                <PageLoader message="Calculating real-time analytics..." size="md" variant="brand" className="min-h-0 py-0" />
            </div>
        )
    }

    if (error) {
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
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Proxies Sold Today</CardTitle>
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-xl sm:text-2xl font-bold">{data.summary.proxiesSoldToday}</div>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">Orders completed today</p>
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
        </div>
    )
}
