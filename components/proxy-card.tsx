"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Copy,
  Check,
  Clock,
  Eye,
  EyeOff,
  Server,
  Globe,
  ShoppingBag,
  StickyNote,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
  Loader2,
  CheckCircle2,
} from "lucide-react"

export interface DashboardProxyItem {
  id: string
  ip: string
  port: number
  username?: string
  password?: string
  country: string
  countryCode: string
  category?: "fb_marketplace" | "residential" | "static_isp" | string
  city?: string
  state?: string
  protocol?: string
  expiresAt: string
  purchasedAt: string
  isExpired?: boolean
  status?: "available" | "expired" | "dead"
  uniqueCode?: string
  note?: string
  refunded?: boolean
  refundAmount?: number
  hasRefundTicket?: boolean
}

interface ProxyCardProps {
  proxy: DashboardProxyItem
  isExpired?: boolean
  onRefresh?: () => void
  onClaimProxy?: (proxy: DashboardProxyItem, mode: "refund" | "replacement") => void
}

function formatUtcTimestamp(dateStr: string) {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "—"
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  const hours = String(d.getUTCHours()).padStart(2, "0")
  const minutes = String(d.getUTCMinutes()).padStart(2, "0")
  return `${month}/${day}/${year} ${hours}:${minutes} UTC`
}

function formatDurationRemaining(ms: number) {
  if (ms <= 0) return "0m"
  const totalMinutes = Math.ceil(ms / 60000)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function ProxyCard({ proxy, isExpired = false, onRefresh, onClaimProxy }: ProxyCardProps) {
  const [copiedFormat, setCopiedFormat] = useState<"url" | "colon" | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  // Note state (Section 15 Q6)
  const [note, setNote] = useState(proxy.note || "")
  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState(proxy.note || "")
  const [savingNote, setSavingNote] = useState(false)

  // Automatic 2-hour offline refund state (Section 4)
  const [refundLoading, setRefundLoading] = useState(false)
  const [refundFeedback, setRefundFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    setNote(proxy.note || "")
    setNoteDraft(proxy.note || "")
  }, [proxy.note])

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const purchasedAtMs = new Date(proxy.purchasedAt).getTime()
  const elapsedMs = Number.isNaN(purchasedAtMs) ? Infinity : Math.max(0, nowMs - purchasedAtMs)

  const twoHoursMs = 2 * 60 * 60 * 1000
  const threeHoursMs = 3 * 60 * 60 * 1000
  const fiveHoursMs = 5 * 60 * 60 * 1000

  const isStatic = proxy.category === "static_isp"
  const isFb = proxy.category === "fb_marketplace"
  const isRefunded = Boolean(proxy.refunded)
  const withinTwoHours = !isRefunded && elapsedMs <= twoHoursMs
  const withinFiveHours = !isRefunded && elapsedMs <= fiveHoursMs
  const fbReplacementEligible = !isStatic && !isExpired && !isRefunded && elapsedMs >= threeHoursMs
  const fbReplacementRemainingMs = threeHoursMs - elapsedMs

  const urlFormat =
    proxy.username && proxy.password
      ? `${proxy.username}:${proxy.password}@${proxy.ip}:${proxy.port}`
      : `${proxy.ip}:${proxy.port}`

  const colonFormat =
    proxy.username && proxy.password
      ? `${proxy.ip}:${proxy.port}:${proxy.username}:${proxy.password}`
      : `${proxy.ip}:${proxy.port}`

  const maskedString =
    proxy.username && proxy.password
      ? `${proxy.ip}:${proxy.port}:${proxy.username}:${showPassword ? proxy.password : "••••••••"}`
      : `${proxy.ip}:${proxy.port}`

  const copyFormat = async (type: "url" | "colon") => {
    const text = type === "url" ? urlFormat : colonFormat
    await navigator.clipboard.writeText(text)
    setCopiedFormat(type)
    setTimeout(() => setCopiedFormat(null), 2000)
  }

  const handleSaveNote = async () => {
    setSavingNote(true)
    try {
      const res = await fetch("/api/user/proxies/note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId: proxy.id, note: noteDraft }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setNote(data.note || "")
        setEditingNote(false)
      }
    } catch {
      // Keep editor open on network error
    } finally {
      setSavingNote(false)
    }
  }

  const handleAutoRefund = async () => {
    setRefundFeedback(null)
    setRefundLoading(true)
    try {
      const res = await fetch("/api/user/proxies/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId: proxy.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setRefundFeedback({
          type: "error",
          text: data.error || "Unable to verify offline status for automatic refund.",
        })
      } else {
        setRefundFeedback({
          type: "success",
          text: data.message || "Refund credited to your Bambi Proxy balance.",
        })
        setTimeout(() => {
          onRefresh?.()
        }, 1200)
      }
    } catch {
      setRefundFeedback({
        type: "error",
        text: "Network error verifying proxy status. Please try again.",
      })
    } finally {
      setRefundLoading(false)
    }
  }

  const statusLabel = isRefunded
    ? `Refunded${proxy.refundAmount ? ` (KES ${proxy.refundAmount})` : ""}`
    : proxy.status === "dead"
      ? "Offline"
      : isExpired
        ? "Expired"
        : "Active"

  return (
    <Card
      className={`overflow-hidden bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] rounded-2xl transition-all hover:border-[#245BDB]/50 ${
        isExpired || proxy.status === "dead" || isRefunded ? "opacity-75" : ""
      }`}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            {isStatic ? (
              <Server className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0" />
            ) : isFb ? (
              <ShoppingBag className="h-4 w-4 text-[#2E90FA] shrink-0" />
            ) : (
              <Globe className="h-4 w-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
            )}
            <span className="truncate">{proxy.country}</span>
            {proxy.city && <span className="text-xs font-normal text-slate-400">({proxy.city})</span>}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase px-2 py-0.5 rounded border ${
                isStatic
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                  : isFb
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              }`}
            >
              {isStatic ? "Static ISP" : isFb ? "FB Marketplace" : "Premium Residential"}
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#111318] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-[#262934]">
              {(proxy.protocol || "SOCKS5/HTTPS").toUpperCase()}
            </span>
          </div>
        </div>

        <Badge
          variant={isExpired || proxy.status === "dead" || isRefunded ? "destructive" : "default"}
          className={
            isRefunded
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20"
              : !isExpired && proxy.status !== "dead"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20"
                : ""
          }
        >
          {statusLabel}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Masked Credential Box */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              IP : Port : User : Pass
            </span>
            {proxy.password && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
          <code className="block font-mono text-xs sm:text-[13px] font-semibold break-all text-slate-800 dark:text-slate-200">
            {maskedString}
          </code>

          {!isExpired && !isRefunded && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyFormat("colon")}
                className="h-8 text-xs font-bold bg-white dark:bg-[#141519] border-slate-200 dark:border-[#262934] hover:border-[#245BDB]"
              >
                {copiedFormat === "colon" ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    IP:Port:U:P
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyFormat("url")}
                className="h-8 text-xs font-bold bg-white dark:bg-[#141519] border-slate-200 dark:border-[#262934] hover:border-[#245BDB]"
              >
                {copiedFormat === "url" ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    U:P@IP:Port
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Section 1: FB Marketplace 3-Hour Replacement Eligibility Tracker (Residential Proxies) */}
        {!isStatic && !isExpired && !isRefunded && !Number.isNaN(purchasedAtMs) && (
          <div
            className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
              fbReplacementEligible
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                : "bg-blue-500/5 border-blue-500/20 text-slate-600 dark:text-slate-300"
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {fbReplacementEligible ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-[#3B82F6] shrink-0" />
              )}
              <span className="font-semibold truncate">
                {fbReplacementEligible
                  ? "FB Marketplace Replacement Eligible (3h+)"
                  : `FB Marketplace Replacement in ${formatDurationRemaining(fbReplacementRemainingMs)}`}
              </span>
            </div>
            {fbReplacementEligible && onClaimProxy && (
              <button
                type="button"
                onClick={() => onClaimProxy(proxy, "replacement")}
                className="shrink-0 font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline inline-flex items-center gap-1"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Replace</span>
              </button>
            )}
          </div>
        )}

        {/* Section 15 Q6: Proxy Note Section */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#111318] px-3 py-2 space-y-2">
          {!editingNote ? (
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5 min-w-0 text-xs">
                <StickyNote className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                {note ? (
                  <p className="text-slate-700 dark:text-slate-300 break-words leading-snug">{note}</p>
                ) : (
                  <span className="text-slate-400 italic text-[11px]">No note added</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(note)
                  setEditingNote(true)
                }}
                className="shrink-0 text-[11px] font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline"
              >
                {note ? "Edit Note" : "Add Note"}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Input
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                maxLength={500}
                placeholder="Add a custom note for this proxy..."
                className="h-8 text-xs bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-lg"
              />
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingNote(false)}
                  className="h-7 px-2.5 text-xs rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingNote}
                  onClick={handleSaveNote}
                  className="h-7 px-3 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg"
                >
                  {savingNote ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save Note"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Section 4 & Section 5: Automatic Refund (<= 2h) & Claim Bad Proxy (<= 5h) */}
        {!isRefunded && (withinTwoHours || withinFiveHours || proxy.hasRefundTicket) && (
          <div className="space-y-2 pt-0.5">
            {refundFeedback && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                  refundFeedback.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-300"
                }`}
              >
                {refundFeedback.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!isExpired && withinTwoHours && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={refundLoading}
                  onClick={handleAutoRefund}
                  className="h-8 text-xs font-bold border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 bg-white dark:bg-[#141519] rounded-lg"
                  title="Automatically verifies if the proxy went offline within 2 hours of purchase and credits your wallet balance"
                >
                  {refundLoading ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3 w-3 mr-1" />
                  )}
                  Refund
                </Button>
              )}

              {withinFiveHours && !proxy.hasRefundTicket && onClaimProxy && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onClaimProxy(proxy, "refund")}
                  className="h-8 text-xs font-bold border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 bg-white dark:bg-[#141519] rounded-lg"
                  title="Create an official Refund support ticket within 5 hours of purchase"
                >
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Claim Bad Proxy
                </Button>
              )}

              {proxy.hasRefundTicket && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  Refund Ticket Submitted
                </span>
              )}
            </div>
          </div>
        )}

        {/* Purchase & Expiration Timestamps Footer */}
        <div className="pt-1.5 border-t border-slate-100 dark:border-[#22252C] space-y-1 text-xs">
          <div className="flex items-center justify-between">
            {proxy.uniqueCode ? (
              <span className="font-mono font-bold text-[#3B82F6] bg-blue-500/10 px-2 py-0.5 rounded text-[11px]">
                #{proxy.uniqueCode}
              </span>
            ) : (
              <span className="text-slate-400 font-medium text-xs">Proxy Record</span>
            )}
            <span className="text-slate-500 dark:text-slate-400 font-medium text-xs">
              Purchased: {formatUtcTimestamp(proxy.purchasedAt)}
            </span>
          </div>
          <div className="flex items-center justify-end gap-1 font-semibold text-slate-500 dark:text-slate-400 text-xs">
            <Clock className="h-3.5 w-3.5" />
            <span>Expires: {formatUtcTimestamp(proxy.expiresAt)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
