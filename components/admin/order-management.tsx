"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Copy, Check, Search, Clock, Smartphone, Wallet, RefreshCw, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface Order {
  id: string
  userId: string
  userEmail: string
  country: string
  duration: string
  price: number
  paymentMethod?: string
  phoneNumber?: string
  mpesaReceiptNumber?: string
  status: string
  failureReason?: string
  createdAt: string
  paidAt?: string
}

export function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>(() => getAdminCache("orders", []))
  const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("orders"))
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const fetchOrders = async (silent = true) => {
    if (!silent && orders.length === 0) {
      setLoading(true)
    }
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" })
      const data = await res.json()
      const fetchedOrders = data.orders || []
      setOrders(fetchedOrders)
      setAdminCache("orders", fetchedOrders)
    } catch (error) {
      console.error("Failed to fetch orders:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders(true)
  }, [])

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchOrders(silent)
    },
    {
      intervalMs: 15000,
      enabled: true,
      isPaused: updatingId !== null,
    }
  )

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id)
    try {
      setOrders((prev) => {
        const next = prev.map((o) => (o.id === id ? { ...o, status } : o))
        setAdminCache("orders", next)
        return next
      })
      await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
    } catch (error) {
      console.error("Failed to update order:", error)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatOrderDateTime = (dateStr?: string) => {
    if (!dateStr) return { date: "-", time: "-" }
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return { date: "-", time: "-" }
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">Paid</Badge>
      case "pending":
        return <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border border-amber-500/30">Pending</Badge>
      case "failed":
        return <Badge variant="destructive">Failed</Badge>
      case "cancelled":
        return <Badge variant="outline">Cancelled</Badge>
      case "expired":
        return <Badge variant="outline">Expired</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!o) return false
      const matchesStatus = statusFilter === "all" || o.status === statusFilter
      const q = searchQuery.toLowerCase().trim()
      if (!q) return matchesStatus

      const matchesSearch =
        Boolean(o.id && String(o.id).toLowerCase().includes(q)) ||
        Boolean(o.userEmail && o.userEmail.toLowerCase().includes(q)) ||
        Boolean(o.phoneNumber && String(o.phoneNumber).toLowerCase().includes(q)) ||
        Boolean(o.country && o.country.toLowerCase().includes(q)) ||
        Boolean(o.mpesaReceiptNumber && o.mpesaReceiptNumber.toLowerCase().includes(q))

      return matchesStatus && matchesSearch
    })
  }, [orders, searchQuery, statusFilter])

  if (loading && orders.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <PageLoader message="Loading orders..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  return (
    <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black overflow-hidden shadow-sm">
      <CardHeader className="p-4 sm:p-6 border-b border-slate-100 dark:border-[#181D29]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold">
              Orders Management ({orders.length})
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Review order placement timestamps, payment methods, M-Pesa phone numbers, and fulfillment status.
            </CardDescription>
          </div>
          <SyncIndicator
            isRefreshing={isRefreshing}
            onRefresh={refresh}
            lastUpdated={lastUpdated}
            className="w-fit self-start sm:self-auto"
          />
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by email, M-Pesa phone, country, or order ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs h-9 bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#22252B]"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[150px] text-xs h-9 bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#22252B]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0 sm:p-6">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 px-4">
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">No orders found</p>
            <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or status filter</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto border border-slate-200 dark:border-[#181D29] rounded-xl">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-[#0E1015]">
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Order Time</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Customer</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Payment / Phone</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Proxy Spec</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Price</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Status</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Reason</TableHead>
                    <TableHead className="whitespace-nowrap text-xs font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const { date, time } = formatOrderDateTime(order.createdAt)
                    const isMpesa = order.paymentMethod === "mpesa" || Boolean(order.phoneNumber)

                    return (
                      <TableRow key={order.id} className="border-b border-slate-100 dark:border-[#181D29] hover:bg-slate-50/70 dark:hover:bg-[#121418]">
                        {/* Order Time (Date & Time when made) */}
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-semibold text-xs text-slate-900 dark:text-zinc-100">{date}</span>
                            <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                              {time}
                            </span>
                          </div>
                        </TableCell>

                        {/* Customer */}
                        <TableCell className="max-w-[200px] whitespace-nowrap text-xs" title={order.userEmail}>
                          <div className="flex items-center gap-1.5 group">
                            <span className="truncate font-medium">{order.userEmail}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleCopy(order.userEmail, `email-${order.id}`)}
                            >
                              {copiedId === `email-${order.id}` ? (
                                <Check className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <Copy className="h-3 w-3 text-muted-foreground" />
                              )}
                            </Button>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            ID: {order.id.slice(-6)}
                          </span>
                        </TableCell>

                        {/* Payment & Phone Number (M-Pesa highlighted) */}
                        <TableCell className="whitespace-nowrap">
                          {isMpesa ? (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  <Smartphone className="h-3 w-3" />
                                  M-Pesa
                                </span>
                                <span className="font-mono text-xs font-bold text-slate-900 dark:text-zinc-100">
                                  {order.phoneNumber || "No phone"}
                                </span>
                                {order.phoneNumber && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5 text-muted-foreground hover:text-slate-900 dark:hover:text-white"
                                    onClick={() => handleCopy(order.phoneNumber!, `phone-${order.id}`)}
                                  >
                                    {copiedId === `phone-${order.id}` ? (
                                      <Check className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </Button>
                                )}
                              </div>
                              {order.mpesaReceiptNumber && (
                                <span className="text-[10px] font-mono text-muted-foreground">
                                  Ref: <strong className="text-slate-700 dark:text-zinc-300">{order.mpesaReceiptNumber}</strong>
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-0.5">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-[#1A1D24] text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800 w-fit">
                                <Wallet className="h-3 w-3" />
                                {order.paymentMethod === "balance"
                                  ? "Wallet Balance"
                                  : order.paymentMethod === "ltc"
                                  ? "Litecoin (LTC)"
                                  : order.paymentMethod || "Wallet"}
                              </span>
                              {order.phoneNumber && (
                                <span className="text-[11px] font-mono text-muted-foreground">
                                  {order.phoneNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </TableCell>

                        {/* Proxy Spec */}
                        <TableCell className="whitespace-nowrap text-xs">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-900 dark:text-zinc-100">{order.country}</span>
                            <span className="text-[11px] text-muted-foreground capitalize">{order.duration}</span>
                          </div>
                        </TableCell>

                        {/* Price */}
                        <TableCell className="whitespace-nowrap text-xs font-bold text-slate-900 dark:text-white">
                          KES {order.price?.toLocaleString()}
                        </TableCell>

                        {/* Status */}
                        <TableCell className="whitespace-nowrap">{getStatusBadge(order.status)}</TableCell>

                        {/* Failure Reason */}
                        <TableCell className="text-xs text-muted-foreground max-w-[160px] truncate" title={order.failureReason}>
                          {order.status === "failed" || order.status === "cancelled" ? (
                            <span className="text-rose-500 text-[11px]">{order.failureReason || "-"}</span>
                          ) : (
                            "-"
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell>
                          <Select
                            value={order.status}
                            onValueChange={(value) => handleStatusChange(order.id, value)}
                            disabled={updatingId === order.id}
                          >
                            <SelectTrigger className="w-28 text-xs h-8 bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#22252B]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="failed">Failed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                              <SelectItem value="expired">Expired</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View (100% responsive, zero horizontal scrolling) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-[#181D29]">
              {filteredOrders.map((order) => {
                const { date, time } = formatOrderDateTime(order.createdAt)
                const isMpesa = order.paymentMethod === "mpesa" || Boolean(order.phoneNumber)

                return (
                  <div key={order.id} className="p-4 space-y-3">
                    {/* Header Row: Order Time & Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">{date}</span>
                        <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {time}
                        </span>
                      </div>
                      <div>{getStatusBadge(order.status)}</div>
                    </div>

                    {/* Customer Email */}
                    <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-[#121418] p-2 rounded-lg border border-slate-200/60 dark:border-[#1E222B]">
                      <div className="truncate mr-2">
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">Customer</p>
                        <p className="font-semibold text-slate-800 dark:text-zinc-200 truncate">{order.userEmail}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={() => handleCopy(order.userEmail, `m-email-${order.id}`)}
                      >
                        {copiedId === `m-email-${order.id}` ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3 text-muted-foreground" />
                        )}
                      </Button>
                    </div>

                    {/* Payment & M-Pesa Phone */}
                    <div className="text-xs">
                      <p className="text-[10px] text-muted-foreground uppercase font-medium mb-1">Payment Method</p>
                      {isMpesa ? (
                        <div className="flex flex-col gap-1 p-2 bg-emerald-500/10 dark:bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                              <Smartphone className="h-3.5 w-3.5" />
                              M-Pesa Phone:
                            </span>
                            <span className="font-mono text-xs font-black text-slate-900 dark:text-white">
                              {order.phoneNumber || "No phone"}
                            </span>
                          </div>
                          {order.mpesaReceiptNumber && (
                            <p className="text-[10px] font-mono text-muted-foreground">
                              Receipt: <strong className="text-slate-800 dark:text-zinc-200">{order.mpesaReceiptNumber}</strong>
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-[#1A1D24] text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800">
                          <Wallet className="h-3.5 w-3.5" />
                          {order.paymentMethod === "balance"
                            ? "Wallet Balance"
                            : order.paymentMethod === "ltc"
                            ? "Litecoin (LTC)"
                            : order.paymentMethod || "Wallet"}
                        </span>
                      )}
                    </div>

                    {/* Proxy Details & Price */}
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="bg-slate-50 dark:bg-[#121418] p-2 rounded-lg border border-slate-200/60 dark:border-[#1E222B]">
                        <p className="text-[10px] text-muted-foreground uppercase">Proxy Spec</p>
                        <p className="font-bold text-slate-900 dark:text-zinc-100">{order.country}</p>
                        <p className="text-[10px] text-muted-foreground capitalize">{order.duration}</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#121418] p-2 rounded-lg border border-slate-200/60 dark:border-[#1E222B]">
                        <p className="text-[10px] text-muted-foreground uppercase">Amount</p>
                        <p className="font-black text-sm text-slate-900 dark:text-white">
                          KES {order.price?.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {order.failureReason && (order.status === "failed" || order.status === "cancelled") && (
                      <div className="flex items-center gap-1.5 text-xs text-rose-500 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-[11px] truncate">{order.failureReason}</span>
                      </div>
                    )}

                    {/* Status Changer */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-muted-foreground">Update Status:</span>
                      <Select
                        value={order.status}
                        onValueChange={(value) => handleStatusChange(order.id, value)}
                        disabled={updatingId === order.id}
                      >
                        <SelectTrigger className="w-32 text-xs h-8 bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#22252B]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="failed">Failed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                          <SelectItem value="expired">Expired</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
