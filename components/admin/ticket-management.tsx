"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, Ticket, Send, ArrowLeft, RefreshCw, Wallet, CheckCircle2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface TicketMsg {
  id: string
  senderRole: string
  senderName: string
  message: string
  createdAt: string
}

interface AdminTicket {
  id: string
  ticketNumber: string
  userId: string
  userEmail: string
  userName: string
  subject: string
  category: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "open" | "in_progress" | "resolved" | "closed"
  purchaseId?: string
  proxyLabel?: string
  proxyRefunded?: boolean
  messages: TicketMsg[]
  createdAt: string
  updatedAt: string
}

export function TicketManagement() {
  const { toast } = useToast()
  const [tickets, setTickets] = useState<AdminTicket[]>(() => getAdminCache("tickets", []))
  const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("tickets"))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [replyText, setReplyText] = useState("")
  const [sending, setSending] = useState(false)
  const [approvingRefund, setApprovingRefund] = useState(false)

  const fetchTickets = async (silent = true) => {
    if (!silent && tickets.length === 0) {
      setLoading(true)
    }
    try {
      const res = await fetch("/api/admin/tickets", { cache: "no-store" })
      const data = await res.json()
      if (data.success) {
        const fetched = data.tickets || []
        setTickets(fetched)
        setAdminCache("tickets", fetched)
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("tickets-updated"))
        }
      }
    } catch (err) {
      console.error("Failed to fetch admin tickets:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTickets(true)
  }, [])

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchTickets(silent)
    },
    {
      intervalMs: 15000,
      enabled: true,
      isPaused: sending || approvingRefund,
    }
  )

  const handleStatusChange = async (ticketId: string, status: string) => {
    try {
      setTickets((prev) => {
        const next = prev.map((t) => (t.id === ticketId ? { ...t, status: status as any } : t))
        setAdminCache("tickets", next)
        return next
      })
      const res = await fetch("/api/admin/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, status }),
      })
      if (res.ok) {
        toast({ title: "Status Updated", description: `Ticket marked as ${status.replace("_", " ")}.` })
        await fetchTickets(true)
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to update ticket status" })
    }
  }

  const handleApproveRefund = async (ticketId: string) => {
    setApprovingRefund(true)
    try {
      const res = await fetch("/api/admin/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, approveRefund: true }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({
          title: "Wallet Refund Credited",
          description: `KES ${data.refundAmount?.toLocaleString() || ""} credited to customer balance.`,
        })
        await fetchTickets(true)
      } else {
        toast({
          variant: "destructive",
          title: "Refund Error",
          description: data.error || "Unable to approve refund",
        })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Network error approving refund" })
    } finally {
      setApprovingRefund(false)
    }
  }

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId || !replyText.trim()) return

    setSending(true)
    try {
      const res = await fetch(`/api/tickets/${selectedId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyText }),
      })
      if (res.ok) {
        setReplyText("")
        toast({ title: "Reply Sent", description: "Customer has been notified in their dashboard." })
        await fetchTickets()
      } else {
        const data = await res.json()
        toast({ variant: "destructive", title: "Error", description: data.error || "Failed to send reply" })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Network error" })
    } finally {
      setSending(false)
    }
  }

  const selectedTicket = tickets.find((t) => t.id === selectedId) || null
  const filteredTickets = tickets.filter((t) => (statusFilter === "all" ? true : t.status === statusFilter))

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30">Open</Badge>
      case "in_progress":
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">In Progress</Badge>
      case "resolved":
        return <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">Resolved</Badge>
      default:
        return <Badge variant="secondary">Closed</Badge>
    }
  }

  if (selectedTicket) {
    return (
      <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] rounded-2xl">
        <CardHeader className="border-b border-slate-100 dark:border-[#181D29] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)} className="h-7 px-2 text-xs">
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                All Tickets
              </Button>
              <span className="font-mono text-xs font-bold text-[#3B82F6]">{selectedTicket.ticketNumber}</span>
              {getStatusBadge(selectedTicket.status)}
              {selectedTicket.proxyLabel && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29]">
                  {selectedTicket.proxyLabel}
                </span>
              )}
            </div>
            <CardTitle className="text-base font-bold">{selectedTicket.subject}</CardTitle>
            <CardDescription className="text-xs">
              Customer: <strong>{selectedTicket.userEmail}</strong> ({selectedTicket.userName}) • Category:{" "}
              <span className="uppercase">{selectedTicket.category.replace(/_/g, " ")}</span>
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedTicket.purchaseId && !selectedTicket.proxyRefunded && (
              <Button
                type="button"
                size="sm"
                disabled={approvingRefund}
                onClick={() => handleApproveRefund(selectedTicket.id)}
                className="h-9 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl gap-1.5"
              >
                {approvingRefund ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wallet className="h-3.5 w-3.5" />
                )}
                Approve Balance Refund
              </Button>
            )}
            {selectedTicket.proxyRefunded && (
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Refunded to Balance
              </Badge>
            )}
            <Select value={selectedTicket.status} onValueChange={(v) => handleStatusChange(selectedTicket.id, v)}>
              <SelectTrigger className="w-40 h-9 text-xs bg-slate-50 dark:bg-[#11151D] border-slate-200 dark:border-[#181D29]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
            {selectedTicket.messages.map((m) => {
              const isStaff = m.senderRole === "admin" || m.senderRole === "superadmin"
              return (
                <div
                  key={m.id}
                  className={`p-3.5 sm:p-4 rounded-xl border text-xs space-y-1.5 ${
                    isStaff
                      ? "bg-[#245BDB]/10 border-[#245BDB]/30 ml-2 sm:ml-6"
                      : "bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] mr-2 sm:mr-6"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-bold ${isStaff ? "text-[#3B82F6]" : ""}`}>{m.senderName}</span>
                    <span className="text-slate-400">{new Date(m.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
                </div>
              )
            })}
          </div>

          <form onSubmit={handleReply} className="flex gap-2 pt-3 border-t border-slate-200 dark:border-[#181D29]">
            <Input
              placeholder="Write official staff reply to customer..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="flex-1 h-10 text-xs bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] rounded-xl"
            />
            <Button
              type="submit"
              disabled={sending || !replyText.trim()}
              className="h-10 px-5 bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold rounded-xl gap-1.5"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send Reply
            </Button>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] rounded-2xl">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-[#181D29]">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Ticket className="h-5 w-5 text-[#3B82F6]" />
            <span>Customer Support Tickets ({tickets.length})</span>
          </CardTitle>
          <CardDescription className="text-xs mt-1">
            Respond to 5-hour bad proxy refund claims, FB Marketplace 3-hour replacements, and technical tickets.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="open">Open Only</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loading && tickets.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <PageLoader message="Loading tickets..." size="md" variant="brand" className="min-h-0 py-0" />
          </div>
        ) : filteredTickets.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-14">No support tickets matching filter.</p>
        ) : (
          <div className="space-y-2.5">
            {filteredTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] hover:border-[#245BDB] transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#3B82F6]">{t.ticketNumber}</span>
                    {getStatusBadge(t.status)}
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {t.category.replace(/_/g, " ")}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {t.priority}
                    </Badge>
                    <span className="text-xs text-slate-400">{t.userEmail}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.subject}</p>
                </div>
                <div className="text-xs text-slate-400 shrink-0 sm:text-right">
                  <div>{t.messages.length} message(s)</div>
                  <div>{new Date(t.updatedAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
