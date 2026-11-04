"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, Trash2, AlertCircle, Edit2, ChevronLeft, ChevronRight, Search, Globe, ShieldCheck } from "lucide-react"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/ui/use-toast"
import { AddProxyModal } from "./add-proxy-modal"
import { EditProxyModal } from "./edit-proxy-modal"
import { BulkUploadModal, type BulkUploadConfig } from "./bulk-upload-modal"
import { parseProxyString } from "@/lib/proxy-parser"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface Proxy {
  id: string
  ip: string
  port: number
  username?: string
  password?: string
  country: string
  countryCode: string
  category?: "fb_marketplace" | "residential" | "static_isp"
  protocol?: "http" | "socks5" | "both"
  planDuration?: "daily" | "weekly" | "monthly" | "six_months" | "custom"
  validityDays?: number
  city?: string
  state?: string
  maxUsage: number
  currentUsage: number
  expiresAt: string
  isActive: boolean
  status: "available" | "expired" | "dead"
  createdAt: string
}

interface PricingItem {
  id: string
  country: string
  countryCode: string
  category?: string
  daily: number
  isEnabled: boolean
}

export function ProxyManagement() {
  const { toast } = useToast()

  const [proxies, setProxies] = useState<Proxy[]>(() => getAdminCache("proxies", []))
  const [pricing, setPricing] = useState<PricingItem[]>(() => getAdminCache("pricing_countries", []))
  const [loading, setLoading] = useState(() => !hasAdminCache("proxies"))
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState<number>(() => getAdminCache("proxies_total", 0))

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("")
  const [activeFilter, setActiveFilter] = useState("")

  const [editOpen, setEditOpen] = useState(false)
  const [editingProxy, setEditingProxy] = useState<Proxy | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({ open: false, title: "", description: "", onConfirm: () => { } })

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)

    return () => clearTimeout(handler)
  }, [search])

  const fetchProxies = useCallback(
    async (
      currentPage: number,
      currentLimit: number,
      currentSearch: string,
      currentCategory: string,
      currentStatus: string,
      currentActive: string,
      silent = true
    ) => {
      if (!silent && proxies.length === 0) setLoading(true)
      try {
        const url = new URL("/api/admin/proxies", window.location.origin)
        url.searchParams.set("page", currentPage.toString())
        url.searchParams.set("limit", currentLimit.toString())
        if (currentSearch) url.searchParams.set("search", currentSearch)
        if (currentCategory && currentCategory !== "all") {
          url.searchParams.set("category", currentCategory)
        }
        if (currentStatus && currentStatus !== "all_statuses") {
          url.searchParams.set("status", currentStatus)
        }
        if (currentActive && currentActive !== "all_visibility") {
          url.searchParams.set("isActive", currentActive)
        }

        const res = await fetch(url.toString(), { cache: "no-store" })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "Failed to fetch proxies")

        const fetchedProxies = data.proxies || []
        const fetchedTotal = data.pagination?.total || 0
        setProxies(fetchedProxies)
        setTotalPages(data.pagination?.totalPages || 1)
        setTotal(fetchedTotal)
        if (currentPage === 1 && !currentSearch && currentCategory === "all") {
          setAdminCache("proxies", fetchedProxies)
          setAdminCache("proxies_total", fetchedTotal)
        }
        setError(null)
      } catch (err: any) {
        console.error("Failed to fetch proxies:", err)
        if (!silent && proxies.length === 0) setError(err.message)
      } finally {
        setLoading(false)
      }
    },
    [proxies.length]
  )

  const fetchPricing = async () => {
    try {
      const res = await fetch("/api/admin/pricing", { cache: "no-store" })
      const data = await res.json()
      const fetchedPricing = data.pricing || []
      setPricing(fetchedPricing)
      setAdminCache("pricing_countries", fetchedPricing)
    } catch (err) {
      console.error("Failed to fetch pricing:", err)
    }
  }

  useEffect(() => {
    fetchPricing()
  }, [])

  useEffect(() => {
    fetchProxies(page, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, true)
  }, [page, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, fetchProxies])

  // Silent background data sync
  const isPaused = editOpen || confirmDialog.open || submitting
  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    useCallback(
      async (silent = true) => {
        await fetchProxies(page, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, silent)
      },
      [page, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, fetchProxies]
    ),
    {
      intervalMs: 20000,
      enabled: true,
      isPaused,
    }
  )

  const handleAddProxy = async (proxyData: any) => {
    try {
      const res = await fetch("/api/admin/proxies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proxyData),
      })

      if (res.ok) {
        toast({
          title: "Proxy Added",
          description: "Inventory endpoint saved successfully.",
        })
        setPage(1)
        fetchProxies(1, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, true)
        return true
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add proxy",
          variant: "destructive",
        })
        return false
      }
    } catch (err) {
      console.error("Failed to add proxy:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
      return false
    }
  }

  const handleBulkUpload = async (config: BulkUploadConfig): Promise<boolean> => {
    try {
      const selectedPricing =
        pricing.find((p) => p.country === config.country && (p.category || "residential") === config.category) ||
        pricing.find((p) => p.country === config.country)

      if (!selectedPricing) {
        toast({
          title: "Pricing Not Found",
          description: "Please select a valid country from configured pricing.",
          variant: "destructive",
        })
        return false
      }

      const lines = config.rawLines
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.toLowerCase().startsWith("ip,") && !line.toLowerCase().startsWith("ip:"))

      const proxiesToAdd = lines
        .map((line) => {
          // Support CSV lines `ip,port,user,pass,maxUsage,expiresAt` as well as standard proxy strings
          if (line.includes(",") && !line.includes(":")) {
            const parts = line.split(",").map((s) => s.trim())
            return {
              ip: parts[0],
              port: parts[1],
              username: parts[2] || "",
              password: parts[3] || "",
              country: selectedPricing.country,
              countryCode: selectedPricing.countryCode,
              category: config.category,
              protocol: config.protocol,
              planDuration: config.planDuration,
              validityDays: config.validityDays,
              maxUsage: parts[4] || config.defaultMaxUsage,
              expiresAt: parts[5] || config.defaultExpiresAt,
            }
          }

          const parsed = parseProxyString(line)
          if (parsed) {
            return {
              ip: parsed.ip,
              port: parsed.port,
              username: parsed.username || "",
              password: parsed.password || "",
              country: selectedPricing.country,
              countryCode: selectedPricing.countryCode,
              category: config.category,
              protocol: config.protocol,
              planDuration: config.planDuration,
              validityDays: config.validityDays,
              maxUsage: config.defaultMaxUsage,
              expiresAt: config.defaultExpiresAt,
            }
          }

          const parts = line.split(line.includes(",") ? "," : ":").map((s) => s.trim())
          return {
            ip: parts[0],
            port: parts[1],
            username: parts[2] || "",
            password: parts[3] || "",
            country: selectedPricing.country,
            countryCode: selectedPricing.countryCode,
            category: config.category,
            protocol: config.protocol,
            planDuration: config.planDuration,
            validityDays: config.validityDays,
            maxUsage: parts[4] || config.defaultMaxUsage,
            expiresAt: parts[5] || config.defaultExpiresAt,
          }
        })
        .filter((p) => p.ip && p.port)

      if (proxiesToAdd.length === 0) {
        toast({
          title: "No Valid Proxies",
          description: "Could not parse any valid IP:Port lines from the input.",
          variant: "destructive",
        })
        return false
      }

      const res = await fetch("/api/admin/proxies/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proxies: proxiesToAdd }),
      })

      const data = await res.json()
      if (res.ok) {
        const dupInfo = data.skippedDuplicates > 0 ? ` (${data.skippedDuplicates} duplicates skipped)` : ""
        toast({
          title: "Bulk Upload Complete",
          description: `Imported ${data.count} proxies${dupInfo}.`,
        })
        setPage(1)
        fetchProxies(1, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, true)
        return true
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to bulk upload",
          variant: "destructive",
        })
        return false
      }
    } catch (err) {
      console.error("Failed to bulk upload:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
      return false
    }
  }

  const handleToggleActive = async (id: string, isActive: boolean) => {
    const originalProxies = [...proxies]
    setProxies((prev) => prev.map((p) => (p.id === id ? { ...p, isActive } : p)))

    try {
      const res = await fetch(`/api/admin/proxies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) {
        const data = await res.json()
        setProxies(originalProxies)
        toast({
          title: "Error",
          description: data.error || "Failed to toggle active state",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to toggle active state:", err)
      setProxies(originalProxies)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    }
  }

  const handleStatusChange = async (id: string, status: "available" | "expired" | "dead") => {
    const originalProxies = [...proxies]
    setProxies((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)))

    try {
      const res = await fetch(`/api/admin/proxies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const data = await res.json()
        setProxies(originalProxies)
        toast({
          title: "Error",
          description: data.error || "Failed to update status",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update status:", err)
      setProxies(originalProxies)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    }
  }

  const handleEditClick = (proxy: Proxy) => {
    setEditingProxy(proxy)
    setEditOpen(true)
  }

  const handleSaveEdit = async (id: string, updatedFields: any) => {
    const originalProxies = [...proxies]
    setProxies((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
      setAdminCache("proxies", next)
      return next
    })

    try {
      const res = await fetch(`/api/admin/proxies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields),
      })

      if (res.ok) {
        toast({
          title: "Success",
          description: "Proxy updated successfully",
        })
        return true
      } else {
        const data = await res.json()
        setProxies(originalProxies)
        toast({
          title: "Error",
          description: data.error || "Failed to update proxy",
          variant: "destructive",
        })
        return false
      }
    } catch (err) {
      console.error("Failed to update proxy:", err)
      setProxies(originalProxies)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
      return false
    }
  }

  const handleDelete = (id: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Proxy",
      description: "This proxy will be permanently deleted. This action cannot be undone.",
      onConfirm: async () => {
        setSubmitting(true)
        const originalProxies = [...proxies]
        setProxies((prev) => prev.filter((p) => p.id !== id))
        const prevTotal = total
        setTotal((prev) => Math.max(0, prev - 1))

        try {
          const res = await fetch(`/api/admin/proxies/${id}`, { method: "DELETE" })
          if (res.ok) {
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            toast({
              title: "Success",
              description: "Proxy deleted successfully",
            })
            fetchProxies(page, limit, debouncedSearch, categoryFilter, statusFilter, activeFilter, true)
          } else {
            const data = await res.json()
            setProxies(originalProxies)
            setTotal(prevTotal)
            toast({
              title: "Error",
              description: data.error || "Failed to delete proxy",
              variant: "destructive",
            })
          }
        } catch (err) {
          console.error("Failed to delete proxy:", err)
          setProxies(originalProxies)
          setTotal(prevTotal)
          toast({
            title: "Error",
            description: "An unexpected error occurred",
            variant: "destructive",
          })
        } finally {
          setSubmitting(false)
        }
      },
    })
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-destructive/10 p-4 mb-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-destructive">Error Loading Data</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
      </div>
    )
  }

  const noPricingConfigured = pricing.length === 0

  return (
    <div className="space-y-6">
      {noPricingConfigured && (
        <div className="flex items-center gap-2 rounded-md bg-amber-500/10 p-4 text-amber-600">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">Please add country pricing first before adding proxies.</p>
        </div>
      )}

      {/* Action Header & Category Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap rounded-xl border border-slate-200 dark:border-[#181D29] bg-white dark:bg-[#0B0D12] p-1 w-fit gap-1">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("all")
              setPage(1)
            }}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${categoryFilter === "all"
              ? "bg-[#245BDB] text-white"
              : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            All Inventory
          </button>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("fb_marketplace")
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${categoryFilter === "fb_marketplace"
              ? "bg-[#245BDB] text-white"
              : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            <Globe className="h-3.5 w-3.5" />
            FB Marketplace
          </button>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("residential")
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${categoryFilter === "residential"
              ? "bg-[#245BDB] text-white"
              : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Residential
          </button>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("static_isp")
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${categoryFilter === "static_isp"
              ? "bg-[#245BDB] text-white"
              : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Static ISP
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <AddProxyModal
            pricing={pricing}
            onAdd={handleAddProxy}
            noPricingConfigured={noPricingConfigured}
          />
          <BulkUploadModal
            pricing={pricing}
            onUpload={handleBulkUpload}
            noPricingConfigured={noPricingConfigured}
          />
          <EditProxyModal
            proxy={editingProxy}
            open={editOpen}
            onOpenChange={setEditOpen}
            onSave={handleSaveEdit}
          />
        </div>
      </div>

      {/* Filtering Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 dark:text-zinc-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IP, country, city..."
            className="pl-9 bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] h-11 rounded-xl"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] h-11 rounded-xl">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all_statuses">All Statuses</SelectItem>
            <SelectItem value="available">Available Only</SelectItem>
            <SelectItem value="expired">Expired Only</SelectItem>
            <SelectItem value="dead">Dead Only</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={activeFilter}
          onValueChange={(v) => {
            setActiveFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] h-11 rounded-xl">
            <SelectValue placeholder="All Visibility" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all_visibility">All Visibility</SelectItem>
            <SelectItem value="true">Active Only</SelectItem>
            <SelectItem value="false">Inactive Only</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={limit.toString()}
          onValueChange={(v) => {
            setLimit(Number(v))
            setPage(1)
          }}
        >
          <SelectTrigger className="bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] h-11 rounded-xl">
            <SelectValue placeholder="50 rows per page" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="25">25 rows per page</SelectItem>
            <SelectItem value="50">50 rows per page</SelectItem>
            <SelectItem value="100">100 rows per page</SelectItem>
            <SelectItem value="250">250 rows per page</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-[#11151D]">
        <CardHeader className="flex flex-row items-center justify-between gap-4 p-4 sm:p-6 pb-2 sm:pb-4">
          <CardTitle>Proxy Inventory ({total})</CardTitle>
          <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
        </CardHeader>
        <CardContent className="p-0 sm:p-6 overflow-hidden">
          {loading && proxies.length === 0 ? (
            <div className="flex items-center justify-center py-16">
              <PageLoader message="Loading proxy inventory..." size="md" variant="brand" className="min-h-0 py-0" />
            </div>
          ) : proxies.length === 0 ? (
            <p className="text-center text-muted-foreground py-16">No proxies found matching your criteria</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>IP:Port</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Protocol</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Proxy Status</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proxies.map((proxy) => {
                    const isStatic = proxy.category === "static_isp"
                    return (
                      <TableRow key={proxy.id} className="transition-colors hover:bg-muted/30">
                        <TableCell className="font-mono text-sm whitespace-nowrap">
                          {proxy.ip}:{proxy.port}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            {isStatic ? (
                              <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/20">
                                Static ISP
                              </Badge>
                            ) : proxy.category === "fb_marketplace" ? (
                              <Badge className="bg-blue-500/15 text-blue-400 border border-blue-500/30 hover:bg-blue-500/20">
                                FB Marketplace
                              </Badge>
                            ) : (
                              <Badge className="bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/20">
                                Residential
                              </Badge>
                            )}
                            {proxy.planDuration === "daily" || proxy.validityDays === 1 ? (
                              <span className="text-[10px] font-semibold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">
                                Daily (24h)
                              </span>
                            ) : proxy.planDuration === "weekly" || proxy.validityDays === 7 ? (
                              <span className="text-[10px] font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 rounded">
                                Weekly (7d)
                              </span>
                            ) : proxy.planDuration === "monthly" || proxy.validityDays === 30 ? (
                              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                                Monthly (30d)
                              </span>
                            ) : proxy.planDuration === "six_months" || (proxy.validityDays && proxy.validityDays >= 180) ? (
                              <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                6 Months (180d)
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-slate-400 bg-slate-500/10 border border-slate-500/20 px-1.5 py-0.5 rounded">
                                Custom Expiry
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="font-medium">{proxy.country}</div>
                          {(proxy.city || proxy.state) && (
                            <div className="text-xs text-muted-foreground">
                              {[proxy.city, proxy.state].filter(Boolean).join(", ")}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="uppercase text-xs font-mono text-muted-foreground">
                          {proxy.protocol === "both" ? "HTTP/SOCKS5" : proxy.protocol || "HTTP"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {proxy.currentUsage}/{proxy.maxUsage}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {new Date(proxy.expiresAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {proxy.status === "dead" ? (
                            <Badge className="bg-red-500/20 text-red-500 hover:bg-red-500/30">Dead</Badge>
                          ) : new Date(proxy.expiresAt) < new Date() ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : proxy.currentUsage >= proxy.maxUsage ? (
                            <Badge variant="secondary">Full</Badge>
                          ) : (
                            <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">Available</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={proxy.status}
                            onValueChange={(v) => handleStatusChange(proxy.id, v as any)}
                          >
                            <SelectTrigger className="w-32 bg-zinc-950/40 border-border/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="available">Available</SelectItem>
                              <SelectItem value="expired">Expired</SelectItem>
                              <SelectItem value="dead">Dead</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={proxy.isActive}
                            onCheckedChange={(checked) => handleToggleActive(proxy.id, checked)}
                          />
                        </TableCell>
                        <TableCell className="flex gap-1.5">
                          <Button variant="ghost" size="icon" onClick={() => handleEditClick(proxy)}>
                            <Edit2 className="h-4 w-4 text-blue-500" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(proxy.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border/10 pt-4 mt-6 gap-4 px-4 sm:px-0">
              <div className="text-sm text-muted-foreground text-center sm:text-left">
                Showing Page <span className="font-semibold text-foreground">{page}</span> of{" "}
                <span className="font-semibold text-foreground">{totalPages}</span> ({total} total proxies)
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="bg-zinc-950/40 border-border/50 hover:bg-accent/5"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="bg-zinc-950/40 border-border/50 hover:bg-accent/5"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText="Delete"
        onConfirm={confirmDialog.onConfirm}
        isLoading={submitting}
        variant="destructive"
      />
    </div>
  )
}
