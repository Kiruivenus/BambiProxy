"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProxyCard, type DashboardProxyItem } from "@/components/proxy-card"
import { CustomerTickets, type InitialProxyClaim } from "@/components/customer-tickets"
import {
  Loader2,
  Clock,
  Mail,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Server,
  Wallet,
  Download,
  FileSpreadsheet,
  Check,
  Ticket,
  KeyRound,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface PurchasedEmail {
  id: string
  emailAddress: string
  password: string
  domain: string
  server?: string
  purchasedAt: string
}

export function DashboardTabs() {
  const [activeProxies, setActiveProxies] = useState<DashboardProxyItem[]>([])
  const [expiredProxies, setExpiredProxies] = useState<DashboardProxyItem[]>([])
  const [purchasedEmails, setPurchasedEmails] = useState<PurchasedEmail[]>([])
  const [balance, setBalance] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())
  const [copiedItem, setCopiedItem] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const [activeTab, setActiveTab] = useState("residential")
  const [initialClaim, setInitialClaim] = useState<InitialProxyClaim | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get("tab")
      if (tab === "static_isp" || tab === "expired" || tab === "emails" || tab === "tickets") {
        setActiveTab(tab)
      } else if (tab === "active" || tab === "residential") {
        setActiveTab("residential")
      }
    }
  }, [])

  const fetchData = useCallback(async () => {
    try {
      const [activeRes, expiredRes, emailsRes, balanceRes] = await Promise.all([
        fetch("/api/user/proxies?type=active"),
        fetch("/api/user/proxies?type=expired"),
        fetch("/api/user/emails"),
        fetch("/api/user/balance"),
      ])

      const activeData = await activeRes.json()
      const expiredData = await expiredRes.json()
      const emailsData = await emailsRes.json()
      const balanceData = await balanceRes.json()

      const fetchedActive: DashboardProxyItem[] = activeData.proxies || []
      setActiveProxies(fetchedActive)
      setExpiredProxies(expiredData.proxies || [])
      setPurchasedEmails(emailsData.emails || [])
      if (balanceData.balance !== undefined) {
        setBalance(balanceData.balance)
      }

      // Auto-focus Static ISP tab if user has Static ISP proxies and 0 Residential proxies on initial load
      setLoading((wasLoading) => {
        if (wasLoading && fetchedActive.length > 0) {
          const hasRes = fetchedActive.some((p) => !p.category || p.category === "residential")
          const hasStatic = fetchedActive.some((p) => p.category === "static_isp")
          if (!hasRes && hasStatic) {
            setActiveTab("static_isp")
          }
        }
        return false
      })
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const handleClaimProxy = useCallback(
    (proxy: DashboardProxyItem, mode: "refund" | "replacement") => {
      const proxyLabel = `#${proxy.uniqueCode || proxy.id.slice(-4)} (${proxy.ip}:${proxy.port} — ${proxy.country})`
      setInitialClaim({
        purchaseId: proxy.id,
        proxyLabel,
        mode,
      })
      setActiveTab("tickets")
    },
    []
  )

  const handleClearInitialClaim = useCallback(() => {
    setInitialClaim(null)
  }, [])

  const residentialProxies = activeProxies.filter((p) => !p.category || p.category === "residential")
  const staticIspProxies = activeProxies.filter((p) => p.category === "static_isp")

  const formatProxyLine = (p: DashboardProxyItem) =>
    p.username && p.password ? `${p.ip}:${p.port}:${p.username}:${p.password}` : `${p.ip}:${p.port}`

  const handleDownloadTxt = (list: DashboardProxyItem[], filenamePrefix: string) => {
    const content = list.map(formatProxyLine).join("\n")
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `bambiproxy-${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadCsv = (list: DashboardProxyItem[], filenamePrefix: string) => {
    const header = "ID,Category,Country,IP,Port,Username,Password,Protocol,PurchasedAtUTC,ExpiresAtUTC,Note"
    const rows = list.map((p) =>
      [
        p.uniqueCode || "",
        p.category || "residential",
        `"${p.country}"`,
        p.ip,
        p.port,
        p.username || "",
        p.password || "",
        p.protocol || "socks5",
        p.purchasedAt,
        p.expiresAt,
        `"${(p.note || "").replace(/"/g, '""')}"`,
      ].join(",")
    )
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `bambiproxy-${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyAll = async (list: DashboardProxyItem[]) => {
    await navigator.clipboard.writeText(list.map(formatProxyLine).join("\n"))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-2xl">
        <Loader2 className="h-6 w-6 animate-spin text-[#245BDB]" />
      </div>
    )
  }

  const renderExportToolbar = (list: DashboardProxyItem[], slug: string) => {
    if (list.length === 0) return null
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 rounded-xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29]">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          Showing <strong>{list.length}</strong> active endpoint(s)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopyAll(list)}
            className="h-8 text-xs font-bold bg-slate-50 dark:bg-[#11151D] border-slate-200 dark:border-[#181D29]"
          >
            {copiedAll ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
            {copiedAll ? "Copied All" : "Copy All"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadTxt(list, slug)}
            className="h-8 text-xs font-bold bg-slate-50 dark:bg-[#11151D] border-slate-200 dark:border-[#181D29]"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-[#3B82F6]" />
            Export .TXT
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadCsv(list, slug)}
            className="h-8 text-xs font-bold bg-slate-50 dark:bg-[#11151D] border-slate-200 dark:border-[#181D29]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5 text-emerald-500 dark:text-emerald-400" />
            Export .CSV
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Residential Active</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{residentialProxies.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Static ISP Active</p>
          <p className="text-2xl font-extrabold text-emerald-500 mt-1">{staticIspProxies.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Purchase History</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{expiredProxies.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Wallet Balance</p>
          <p className="text-2xl font-extrabold text-[#3B82F6] mt-1">KES {balance.toLocaleString()}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          size="sm"
          className="h-9 px-4 rounded-xl text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white gap-1.5"
          asChild
        >
          <Link href="/buy?category=residential">
            <Globe className="h-3.5 w-3.5" />
            <span>Buy Residential Proxies</span>
          </Link>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-4 rounded-xl text-xs font-bold bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] hover:border-[#245BDB] gap-1.5"
          asChild
        >
          <Link href="/buy?category=static_isp">
            <Server className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Buy Static ISP Proxies</span>
          </Link>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-4 rounded-xl text-xs font-bold bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] hover:border-[#245BDB] gap-1.5"
          asChild
        >
          <Link href="/topup">
            <Wallet className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>Top Up Wallet</span>
          </Link>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-4 rounded-xl text-xs font-bold bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] hover:border-[#245BDB] gap-1.5"
          asChild
        >
          <Link href="/dashboard/settings">
            <KeyRound className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>SOCKS5 Login:Password</span>
          </Link>
        </Button>
      </div>

      {/* Category & Workspace Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex flex-wrap w-full bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] p-1 rounded-xl h-auto mb-6 gap-1">
          <TabsTrigger
            value="residential"
            className="flex-1 min-w-[120px] gap-1.5 py-2 px-3 text-xs font-bold rounded-lg data-[state=active]:bg-[#245BDB] data-[state=active]:text-white"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Residential ({residentialProxies.length})</span>
          </TabsTrigger>
          <TabsTrigger
            value="static_isp"
            className="flex-1 min-w-[120px] gap-1.5 py-2 px-3 text-xs font-bold rounded-lg data-[state=active]:bg-[#245BDB] data-[state=active]:text-white"
          >
            <Server className="h-3.5 w-3.5" />
            <span>Static ISP ({staticIspProxies.length})</span>
          </TabsTrigger>
          <TabsTrigger
            value="expired"
            className="flex-1 min-w-[110px] gap-1.5 py-2 px-3 text-xs font-bold rounded-lg data-[state=active]:bg-[#245BDB] data-[state=active]:text-white"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Purchase History ({expiredProxies.length})</span>
          </TabsTrigger>
          {purchasedEmails.length > 0 && (
            <TabsTrigger
              value="emails"
              className="flex-1 min-w-[100px] gap-1.5 py-2 px-3 text-xs font-bold rounded-lg data-[state=active]:bg-[#245BDB] data-[state=active]:text-white"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Emails ({purchasedEmails.length})</span>
            </TabsTrigger>
          )}
          <TabsTrigger
            value="tickets"
            className="flex-1 min-w-[120px] gap-1.5 py-2 px-3 text-xs font-bold rounded-lg data-[state=active]:bg-[#245BDB] data-[state=active]:text-white"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>Support Tickets</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="residential" className="mt-2 outline-none">
          {renderExportToolbar(residentialProxies, "residential")}
          {residentialProxies.length === 0 ? (
            <div className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-2xl p-12 text-center max-w-2xl mx-auto space-y-4">
              <div className="h-12 w-12 rounded-xl bg-[#245BDB]/10 border border-[#245BDB]/20 flex items-center justify-center mx-auto text-[#3B82F6]">
                <Globe className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Active Residential Proxies</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Purchase authentic residential IPs with instant M-Pesa, Wallet, or Litecoin delivery.
                </p>
              </div>
              <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl h-10 px-6 text-xs font-bold" asChild>
                <Link href="/buy?category=residential">Order Residential Proxies</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {residentialProxies.map((proxy) => (
                <ProxyCard
                  key={proxy.id}
                  proxy={proxy}
                  onRefresh={fetchData}
                  onClaimProxy={handleClaimProxy}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="static_isp" className="mt-2 outline-none">
          {renderExportToolbar(staticIspProxies, "static-isp")}
          {staticIspProxies.length === 0 ? (
            <div className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-2xl p-12 text-center max-w-2xl mx-auto space-y-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-500 dark:text-emerald-400">
                <Server className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Active Static ISP Proxies</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Need fixed, non-rotating dedicated ISP IPs for long-term accounts? Deploy static ISP proxies instantly.
                </p>
              </div>
              <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl h-10 px-6 text-xs font-bold" asChild>
                <Link href="/buy?category=static_isp">Order Static ISP Proxies</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {staticIspProxies.map((proxy) => (
                <ProxyCard
                  key={proxy.id}
                  proxy={proxy}
                  onRefresh={fetchData}
                  onClaimProxy={handleClaimProxy}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="expired" className="mt-2 outline-none">
          {expiredProxies.length === 0 ? (
            <div className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-2xl p-12 text-center max-w-2xl mx-auto">
              <Clock className="h-10 w-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">No Purchase History Yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Expired and refunded proxy records appear here so you can review notes, history, and refund eligibility.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {expiredProxies.map((proxy) => (
                <ProxyCard
                  key={proxy.id}
                  proxy={proxy}
                  isExpired
                  onRefresh={fetchData}
                  onClaimProxy={handleClaimProxy}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="emails" className="mt-2 outline-none">
          <div className="space-y-4">
            {purchasedEmails.map((email) => {
              const passwordVisible = visiblePasswords.has(email.id)
              const handleCopy = (text: string, type: string) => {
                navigator.clipboard.writeText(text)
                setCopiedItem(`${email.id}-${type}`)
                setTimeout(() => setCopiedItem(null), 2000)
              }
              const togglePasswordVisibility = () => {
                setVisiblePasswords((prev) => {
                  const newSet = new Set(prev)
                  if (newSet.has(email.id)) newSet.delete(email.id)
                  else newSet.add(email.id)
                  return newSet
                })
              }

              return (
                <Card
                  key={email.id}
                  className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-xl"
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] p-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Email Address</p>
                        <p className="font-semibold text-sm break-all">{email.emailAddress}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(email.emailAddress, "email")}>
                        <Copy className={`h-4 w-4 ${copiedItem === `${email.id}-email` ? "text-[#3B82F6]" : "text-slate-400"}`} />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] p-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Password</p>
                        <p className="font-mono text-sm font-semibold">
                          {passwordVisible ? email.password : "••••••••••••"}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={togglePasswordVisibility}>
                          {passwordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleCopy(email.password, "password")}>
                          <Copy className={`h-4 w-4 ${copiedItem === `${email.id}-password` ? "text-[#3B82F6]" : "text-slate-400"}`} />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="tickets" className="mt-2 outline-none">
          <CustomerTickets
            initialClaim={initialClaim}
            onClearInitialClaim={handleClearInitialClaim}
            onTicketCreated={fetchData}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
