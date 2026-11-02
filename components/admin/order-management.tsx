"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, Copy, Check } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Order {
  id: string
  userId: string
  userEmail: string
  country: string
  duration: string
  price: number
  phoneNumber: string
  status: string
  failureReason?: string
  createdAt: string
  paidAt?: string
}

export function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/admin/orders")
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (error) {
      console.error("Failed to fetch orders:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      fetchOrders()
    } catch (error) {
      console.error("Failed to update order:", error)
    }
  }

  const handleCopyEmail = (email: string, id: string) => {
    navigator.clipboard.writeText(email)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-green-500/20 text-green-500">Paid</Badge>
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading orders..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  return (
    <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
      <CardHeader className="p-4 sm:p-6 pb-2">
        <CardTitle className="text-base sm:text-lg">All Orders ({orders.length})</CardTitle>
      </CardHeader>
      <CardContent className="p-0 sm:p-6">
        {orders.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-xs sm:text-sm">No orders yet</p>
        ) : (
          <div className="overflow-x-auto border-t sm:border border-slate-200 dark:border-[#181D29] sm:rounded-xl">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-slate-200 dark:border-[#181D29]">
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                  <TableHead className="whitespace-nowrap">Phone</TableHead>
                  <TableHead className="whitespace-nowrap">User</TableHead>
                  <TableHead className="whitespace-nowrap">Country</TableHead>
                  <TableHead className="whitespace-nowrap">Duration</TableHead>
                  <TableHead className="whitespace-nowrap">Price</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Reason</TableHead>
                  <TableHead className="whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id} className="border-b border-slate-100 dark:border-[#181D29]">
                    <TableCell className="whitespace-nowrap text-xs">{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-mono">{order.phoneNumber}</TableCell>
                    <TableCell className="max-w-[200px] whitespace-nowrap text-xs" title={order.userEmail}>
                      <div className="flex items-center gap-2 group">
                        <span className="truncate flex-1">{order.userEmail}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleCopyEmail(order.userEmail, order.id)}
                        >
                          {copiedId === order.id ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <Copy className="h-3 w-3 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{order.country}</TableCell>
                    <TableCell className="capitalize whitespace-nowrap text-xs">{order.duration}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-semibold">KES {order.price}</TableCell>
                    <TableCell className="whitespace-nowrap">{getStatusBadge(order.status)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground italic max-w-[200px] truncate" title={order.failureReason}>
                    {(order.status === "failed" || order.status === "cancelled") ? (order.failureReason || "-") : "-"}
                  </TableCell>
                  <TableCell>
                    <Select value={order.status} onValueChange={(value) => handleStatusChange(order.id, value)}>
                      <SelectTrigger className="w-32">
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
              ))}
            </TableBody>
          </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
