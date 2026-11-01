"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, MessageSquarePlus, Send, ArrowLeft, AlertCircle, Ticket, Info } from "lucide-react"

interface TicketMessage {
  id: string
  senderRole: string
  senderName: string
  message: string
  createdAt: string
}

interface TicketItem {
  id: string
  ticketNumber: string
  subject: string
  category: string
  priority: string
  status: "open" | "in_progress" | "resolved" | "closed"
  proxyLabel?: string
  messages: TicketMessage[]
  createdAt: string
  updatedAt: string
}

interface UserProxyOption {
  id: string
  ip: string
  port: number
  country: string
  uniqueCode?: string
  purchasedAt: string
  refunded?: boolean
  hasRefundTicket?: boolean
}

export interface InitialProxyClaim {
  purchaseId: string
  proxyLabel: string
  mode: "refund" | "replacement"
}

interface CustomerTicketsProps {
  initialClaim?: InitialProxyClaim | null
  onClearInitialClaim?: () => void
  onTicketCreated?: () => void
}

export function CustomerTickets({
  initialClaim,
  onClearInitialClaim,
  onTicketCreated,
}: CustomerTicketsProps = {}) {
  const [tickets, setTickets] = useState<TicketItem[]>([])
  const [userProxies, setUserProxies] = useState<UserProxyOption[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)

  const [subject, setSubject] = useState("")
  const [category, setCategory] = useState("residential_proxy")
  const [priority, setPriority] = useState("medium")
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string>("none")
  const [message, setMessage] = useState("")
  const [replyText, setReplyText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetchTickets()
    fetchUserProxies()
  }, [])

  useEffect(() => {
    if (!initialClaim) return
    setSelectedTicketId(null)
    setCreating(true)
    setError("")
    setSelectedPurchaseId(initialClaim.purchaseId)
    if (initialClaim.mode === "refund") {
      setCategory("refund")
      setPriority("high")
      setSubject(`Refund — ${initialClaim.proxyLabel}`)
    } else {
      setCategory("replacement")
      setPriority("high")
      setSubject(`FB Marketplace 3h Replacement — ${initialClaim.proxyLabel}`)
    }
    onClearInitialClaim?.()
  }, [initialClaim, onClearInitialClaim])

  const fetchTickets = async () => {
    try {
      const res = await fetch("/api/tickets")
      const data = await res.json()
      if (data.success) {
        setTickets(data.tickets || [])
      }
    } catch (err) {
      console.error("Failed to fetch tickets:", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserProxies = async () => {
    try {
      const res = await fetch("/api/user/proxies?type=all")
      const data = await res.json()
      if (Array.isArray(data.proxies)) {
        setUserProxies(data.proxies)
      }
    } catch {
      // Non-blocking
    }
  }

  const handleCategoryChange = (val: string) => {
    setCategory(val)
    if (val === "refund" && !/^refund\b/i.test(subject.trim())) {
      setSubject(subject.trim() ? `Refund — ${subject.trim()}` : "Refund")
    }
  }

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          priority,
          message,
          purchaseId: selectedPurchaseId && selectedPurchaseId !== "none" ? selectedPurchaseId : undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to create ticket")
        setSubmitting(false)
        return
      }

      setSubject("")
      setMessage("")
      setSelectedPurchaseId("none")
      setCreating(false)
      await Promise.all([fetchTickets(), fetchUserProxies()])
      onTicketCreated?.()
    } catch {
      setError("Network error creating support ticket")
    } finally {
      setSubmitting(false)
    }
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicketId || !replyText.trim()) return

    setSubmitting(true)
    setError("")

    try {
      const res = await fetch(`/api/tickets/${selectedTicketId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyText }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to send reply")
        setSubmitting(false)
        return
      }

      setReplyText("")
      await fetchTickets()
    } catch {
      setError("Network error sending reply")
    } finally {
      setSubmitting(false)
    }
  }

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30">Open</Badge>
      case "in_progress":
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">Staff Replied</Badge>
      case "resolved":
        return <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">Resolved</Badge>
      default:
        return <Badge variant="secondary">Closed</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] rounded-2xl">
        <PageLoader message="Loading support tickets..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  if (selectedTicket) {
    return (
      <Card className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] rounded-2xl">
        <CardHeader className="border-b border-slate-200 dark:border-[#22252C] flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTicketId(null)}
                className="h-7 px-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Back
              </Button>
              <span className="text-xs font-mono font-bold text-[#3B82F6]">{selectedTicket.ticketNumber}</span>
              {getStatusBadge(selectedTicket.status)}
              {selectedTicket.proxyLabel && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-[#111318] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#22252C]">
                  {selectedTicket.proxyLabel}
                </span>
              )}
            </div>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
              {selectedTicket.subject}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {selectedTicket.messages.map((m) => {
              const isStaff = m.senderRole === "admin" || m.senderRole === "superadmin"
              return (
                <div
                  key={m.id}
                  className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                    isStaff
                      ? "bg-[#245BDB]/10 border-[#245BDB]/30 ml-4"
                      : "bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C] mr-4"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-bold ${isStaff ? "text-[#3B82F6]" : "text-slate-700 dark:text-slate-200"}`}>
                      {m.senderName}
                    </span>
                    <span className="text-slate-400">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {m.message}
                  </p>
                </div>
              )
            })}
          </div>

          {selectedTicket.status !== "closed" && (
            <form onSubmit={handleSendReply} className="flex gap-2 pt-2 border-t border-slate-200 dark:border-[#22252C]">
              <Input
                placeholder="Write a reply to support..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-xs h-9 sm:h-10 rounded-xl"
              />
              <Button
                type="submit"
                disabled={submitting || !replyText.trim()}
                className="bg-[#245BDB] hover:bg-[#1677FF] text-white h-9 sm:h-10 px-4 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                <span>Reply</span>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    )
  }

  if (creating) {
    const isRefundCategory = category === "refund"

    return (
      <Card className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] rounded-2xl">
        <CardHeader className="border-b border-slate-200 dark:border-[#22252C]">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Open New Support Ticket
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                Select your affected proxy below for bad-proxy refund claims (within 5 hours) or FB Marketplace 3-hour replacements.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setCreating(false)} className="text-xs h-8 px-2.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white">
              Cancel
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleCreateTicket} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {isRefundCategory && (
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                <p className="font-bold text-[#245BDB] dark:text-[#3B82F6] flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>Manual Refund Ticket Rules (Sections 5, 6, 8 & 9)</span>
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <li>Must be submitted within <strong>five (5) hours</strong> after purchase.</li>
                  <li>Subject must begin with <strong>Refund</strong> and the affected proxy must be selected below.</li>
                  <li>Only <strong>one refund ticket</strong> is allowed per proxy; approved refunds credit your Bambi Proxy balance.</li>
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">Category</Label>
                <Select value={category} onValueChange={handleCategoryChange}>
                  <SelectTrigger className="bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs h-9 sm:h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="refund">Refund (Claim Bad Proxy — Within 5h)</SelectItem>
                    <SelectItem value="replacement">Proxy Replacement (FB Marketplace 3h+)</SelectItem>
                    <SelectItem value="residential_proxy">Residential Proxies</SelectItem>
                    <SelectItem value="static_isp_proxy">Static ISP Proxies</SelectItem>
                    <SelectItem value="payment">M-Pesa / LTC Billing</SelectItem>
                    <SelectItem value="general">General Inquiry</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs h-9 sm:h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">
                Select Affected Proxy {isRefundCategory ? "(Required for Refund)" : "(Optional)"}
              </Label>
              <Select value={selectedPurchaseId} onValueChange={setSelectedPurchaseId}>
                <SelectTrigger className="bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs h-9 sm:h-10">
                  <SelectValue placeholder="Select a purchased proxy..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None / Not specific to a single proxy —</SelectItem>
                  {userProxies.map((p) => {
                    const ageHrs = (Date.now() - new Date(p.purchasedAt).getTime()) / 3600000
                    const statusSuffix = p.refunded
                      ? " [Already Refunded]"
                      : p.hasRefundTicket
                        ? " [Refund Ticket Open]"
                        : ageHrs <= 5
                          ? ` [Purchased ${ageHrs.toFixed(1)}h ago]`
                          : ""
                    return (
                      <SelectItem key={p.id} value={p.id}>
                        #{p.uniqueCode || p.id.slice(-4)} — {p.ip}:{p.port} ({p.country}){statusSuffix}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">
                Subject {isRefundCategory ? "(Must begin with 'Refund')" : ""}
              </Label>
              <Input
                placeholder={
                  isRefundCategory
                    ? "Refund — Bad proxy connection issue"
                    : "e.g. Replacement request for Residential Proxy #4821"
                }
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs h-9 sm:h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8E95A2]">Detailed Description</Label>
              <textarea
                rows={4}
                placeholder="Describe the connection issue, error message, or relevant proxy details..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                className="w-full rounded-xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#262934] p-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#245BDB]/40"
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-9 sm:h-10 bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Submit Support Ticket
            </Button>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">My Support Tickets</h3>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#9CA3AF]">
            Submit official Refund claims (within 5 hours), FB Marketplace 3-hour replacements, and technical tickets
          </p>
        </div>
        <Button
          onClick={() => setCreating(true)}
          className="bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold h-8 sm:h-9 px-3.5 sm:px-4 rounded-xl gap-1.5 cursor-pointer shadow-sm"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>New Ticket</span>
        </Button>
      </div>

      {tickets.length === 0 ? (
        <div className="p-10 sm:p-12 rounded-2xl bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] text-center space-y-3">
          <Ticket className="h-9 w-9 text-slate-400 mx-auto opacity-70" />
          <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">No Support Tickets Yet</p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#9CA3AF] max-w-sm mx-auto leading-relaxed">
            Need to claim a bad proxy within 5 hours, request a 3-hour FB Marketplace replacement, or confirm a payment? Open an official ticket here.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {tickets.map((t) => (
            <div
              key={t.id}
              onClick={() => setSelectedTicketId(t.id)}
              className="p-3.5 sm:p-4 rounded-xl bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] hover:border-[#245BDB]/60 hover:bg-slate-50/50 dark:hover:bg-[#181A20] transition-all cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#3B82F6]">{t.ticketNumber}</span>
                  {getStatusBadge(t.status)}
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-[#8E95A2]">{t.category.replace(/_/g, " ")}</span>
                  {t.proxyLabel && (
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                      {t.proxyLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{t.subject}</p>
              </div>
              <div className="text-right shrink-0 text-[11px] text-slate-500 dark:text-[#8E95A2]">
                <p>{t.messages.length} msg(s)</p>
                <p>{new Date(t.updatedAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
