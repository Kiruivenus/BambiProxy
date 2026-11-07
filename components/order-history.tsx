"use client"

import { useState, useEffect } from "react"
import { Loader2, Receipt } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface Order {
  id: string
  country: string
  duration: string
  price: number
  status: string
  createdAt: string
  paidAt?: string
}

export function OrderHistory() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrders()
    const interval = setInterval(fetchOrders, 60000)
    const handleFocus = () => fetchOrders()
    window.addEventListener("focus", handleFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  const fetchOrders = async () => {
    if (typeof document !== "undefined" && document.hidden) return
    try {
      const res = await fetch("/api/user/orders")
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (error) {
      console.error("Failed to fetch orders:", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const normStatus = status.toLowerCase()
    switch (normStatus) {
      case "paid":
      case "completed":
      case "active":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/25">
            Completed
          </span>
        )
      case "pending":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] border border-amber-500/25">
            Pending
          </span>
        )
      case "failed":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25">
            Failed
          </span>
        )
      case "cancelled":
      case "expired":
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-black dark:text-[#9CA3AF] dark:border-[#2D313C] capitalize">
            {status}
          </span>
        )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 rounded-xl bg-slate-50/50 dark:bg-black border border-slate-200 dark:border-[#22252C]">
        <PageLoader message="Loading order history..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#272A34] py-14 text-center bg-slate-50/50 dark:bg-black p-6 space-y-2">
        <Receipt className="h-8 w-8 text-slate-400 mx-auto mb-1.5" />
        <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">No orders yet</h3>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] max-w-xs mx-auto">
          Your complete transaction and payment history will appear here once you place your first order.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Desktop view - Pristine Table Container */}
      <div className="hidden md:block rounded-xl border border-slate-200 dark:border-[#262934] overflow-hidden bg-white dark:bg-black">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-slate-200 dark:border-[#262934] bg-slate-50/60 dark:bg-black hover:bg-transparent">
                <TableHead className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-[#8E95A2] uppercase py-3.5 pl-5">
                  DATE
                </TableHead>
                <TableHead className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-[#8E95A2] uppercase py-3.5">
                  COUNTRY
                </TableHead>
                <TableHead className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-[#8E95A2] uppercase py-3.5">
                  DURATION
                </TableHead>
                <TableHead className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-[#8E95A2] uppercase py-3.5">
                  PRICE
                </TableHead>
                <TableHead className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-[#8E95A2] uppercase py-3.5 pr-5">
                  STATUS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const date = new Date(order.createdAt)
                const year = date.getUTCFullYear()
                const month = String(date.getUTCMonth() + 1).padStart(2, "0")
                const day = String(date.getUTCDate()).padStart(2, "0")
                
                const displayCountry = order.country && order.country.trim() !== "" ? order.country : null
                const displayDuration = order.duration && order.duration.trim() !== "" ? order.duration : null

                return (
                  <TableRow 
                    key={order.id}
                    className="hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors border-b border-slate-200 dark:border-[#22252C] last:border-b-0"
                  >
                    <TableCell className="py-3 pl-5 text-xs font-medium text-slate-600 dark:text-[#9CA3AF]">
                      {`${month}/${day}/${year}`}
                    </TableCell>
                    <TableCell className="py-3 text-xs font-semibold text-slate-900 dark:text-white">
                      {displayCountry || <span className="text-slate-400 font-bold">—</span>}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-600 dark:text-[#9CA3AF] capitalize">
                      {displayDuration || <span className="text-slate-400 font-bold">—</span>}
                    </TableCell>
                    <TableCell className="py-3 text-xs font-extrabold text-slate-900 dark:text-white">
                      KES {order.price.toLocaleString()}
                    </TableCell>
                    <TableCell className="py-3 pr-5">
                      {getStatusBadge(order.status)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile view - Card-Based List View */}
      <div className="block md:hidden space-y-2.5">
        {orders.map((order) => {
          const date = new Date(order.createdAt)
          const year = date.getUTCFullYear()
          const month = String(date.getUTCMonth() + 1).padStart(2, "0")
          const day = String(date.getUTCDate()).padStart(2, "0")
          const displayCountry = order.country && order.country.trim() !== "" ? order.country : null
          const displayDuration = order.duration && order.duration.trim() !== "" ? order.duration : null

          return (
            <div 
              key={order.id} 
              className="bg-slate-50/60 dark:bg-black border border-slate-200 dark:border-[#262934] p-3.5 rounded-xl space-y-2.5"
            >
              {/* Top line: Date and Price */}
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-medium text-slate-500 dark:text-[#8E95A2]">
                  {`${month}/${day}/${year}`}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  KES {order.price.toLocaleString()}
                </span>
              </div>
              
              {/* Bottom line: Status Pill and Location / Duration */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-[#9CA3AF]">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {displayCountry || <span className="text-slate-400 font-bold">—</span>}
                  </span>
                  {displayDuration && (
                    <>
                      <span className="text-slate-400">•</span>
                      <span className="capitalize">{displayDuration}</span>
                    </>
                  )}
                </div>
                <div>
                  {getStatusBadge(order.status)}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
