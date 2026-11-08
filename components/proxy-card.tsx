"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Copy,
  Check,
  Clock,
  Eye,
  EyeOff,
  Globe,
  StickyNote,
  RotateCcw,
  AlertTriangle,
  AlertCircle,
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
  replacementCount?: number
  lastReplacedAt?: string
  maxReplacements?: number
  replacementCooldownHours?: number
}

interface ProxyCardProps {
  proxy: DashboardProxyItem
  isExpired?: boolean
  onRefresh?: () => void
  onClaimProxy?: (proxy: DashboardProxyItem, mode: "refund" | "replacement") => void
  maxReplacements?: number
  replacementCooldownHours?: number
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

function formatTimeSincePurchased(dateStr?: string, currentMs: number = Date.now()): string {
  if (!dateStr) return ""
  const d = new Date(dateStr)
  const timeMs = d.getTime()
  if (Number.isNaN(timeMs)) return ""
  const diffMs = Math.max(0, currentMs - timeMs)
  const totalMinutes = Math.floor(diffMs / (60 * 1000))
  const hours = Math.floor(totalMinutes / 60)
  const days = Math.floor(hours / 24)

  if (days >= 2) return `${days} days ago`
  if (days === 1) return `1 day ago`
  if (hours >= 2) return `${hours} hrs ago`
  if (hours === 1) return `1 hr ago`
  if (totalMinutes >= 2) return `${totalMinutes} mins ago`
  return `Just now`
}

// Country to 2-letter ISO code lookup for Flag CDN
const COUNTRY_TO_ISO: Record<string, string> = {
  "united states": "us",
  "usa": "us",
  "us": "us",
  "united kingdom": "gb",
  "uk": "gb",
  "great britain": "gb",
  "gb": "gb",
  "canada": "ca",
  "ca": "ca",
  "australia": "au",
  "au": "au",
  "new zealand": "nz",
  "newzealand": "nz",
  "nz": "nz",
  "kenya": "ke",
  "ke": "ke",
  "germany": "de",
  "de": "de",
  "france": "fr",
  "fr": "fr",
  "netherlands": "nl",
  "nl": "nl",
  "south africa": "za",
  "za": "za",
  "nigeria": "ng",
  "ng": "ng",
  "india": "in",
  "in": "in",
  "japan": "jp",
  "jp": "jp",
  "brazil": "br",
  "br": "br",
  "singapore": "sg",
  "sg": "sg",
  "ireland": "ie",
  "ie": "ie",
  "italy": "it",
  "it": "it",
  "spain": "es",
  "es": "es",
  "sweden": "se",
  "se": "se",
  "norway": "no",
  "no": "no",
  "switzerland": "ch",
  "ch": "ch",
  "united arab emirates": "ae",
  "uae": "ae",
  "ae": "ae",
  "china": "cn",
  "cn": "cn",
  "hong kong": "hk",
  "hk": "hk",
}

function resolveCountryIso(country?: string, countryCode?: string): string | null {
  if (countryCode) {
    const code = countryCode.trim().toLowerCase()
    if (COUNTRY_TO_ISO[code]) return COUNTRY_TO_ISO[code]
    if (code.length === 2 && /^[a-z]{2}$/.test(code)) return code
    if (code === "usa") return "us"
    if (code === "gbr" || code === "uk") return "gb"
  }
  if (country) {
    const norm = country.trim().toLowerCase()
    if (COUNTRY_TO_ISO[norm]) return COUNTRY_TO_ISO[norm]
    for (const [name, iso] of Object.entries(COUNTRY_TO_ISO)) {
      if (norm.startsWith(name) || norm.includes(name)) {
        return iso
      }
    }
  }
  return null
}

export function ProxyCard({
  proxy,
  isExpired = false,
  onRefresh,
  onClaimProxy,
  maxReplacements,
  replacementCooldownHours,
}: ProxyCardProps) {
  const [copied, setCopied] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [flagError, setFlagError] = useState(false)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  // Ticker to refresh "Purchased X hrs ago" and countdowns every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  // Note state
  const [note, setNote] = useState(proxy.note || "")
  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState(proxy.note || "")
  const [savingNote, setSavingNote] = useState(false)

  // Dead proxy replacement state (ONLY for verified dead proxies)
  const [replacingDeadProxy, setReplacingDeadProxy] = useState(false)
  const [deadReplaceFeedback, setDeadReplaceFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Routine replacement state (after configured hours / cooldown)
  const [replacingProxy, setReplacingProxy] = useState(false)
  const [replaceFeedback, setReplaceFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    setNote(proxy.note || "")
    setNoteDraft(proxy.note || "")
  }, [proxy.note])

  const purchasedAtMs = new Date(proxy.purchasedAt).getTime()
  // Reference time for routine replacement cooldown resets whenever the proxy is replaced
  const referenceTimeMs = proxy.lastReplacedAt
    ? new Date(proxy.lastReplacedAt).getTime()
    : purchasedAtMs
  const elapsedMs = Number.isNaN(referenceTimeMs) ? Infinity : Math.max(0, nowMs - referenceTimeMs)

  const twoHoursMs = 2 * 60 * 60 * 1000
  const cooldownHours =
    replacementCooldownHours ??
    proxy.replacementCooldownHours ??
    3
  const cooldownMs = cooldownHours * 60 * 60 * 1000
  const fiveHoursMs = 5 * 60 * 60 * 1000

  const isStatic = proxy.category === "static_isp"
  const isFb = proxy.category === "fb_marketplace"
  const isDead = proxy.status === "dead"
  const isRefunded = Boolean(proxy.refunded)
  const withinTwoHours = !isRefunded && elapsedMs <= twoHoursMs
  const withinFiveHours = !isRefunded && elapsedMs <= fiveHoursMs

  // Time since initial purchase (never changes upon replacement)
  const timeSincePurchased = formatTimeSincePurchased(proxy.purchasedAt, nowMs)

  const currentReplacementCount = proxy.replacementCount || 0
  const maxReplacementsLimit = maxReplacements ?? proxy.maxReplacements ?? 3
  const hasReachedMaxReplacements = currentReplacementCount >= maxReplacementsLimit

  const fbReplacementEligible =
    !isStatic &&
    !isExpired &&
    !isRefunded &&
    !isDead &&
    !hasReachedMaxReplacements &&
    (cooldownHours === 0 || elapsedMs >= cooldownMs)
  const fbReplacementRemainingMs = Math.max(0, cooldownMs - elapsedMs)

  // Desired format: 0c64:0c64@34.68.187.1:61555 (user:pass@ip:port)
  const standardCopyString =
    proxy.username && proxy.password
      ? `${proxy.username}:${proxy.password}@${proxy.ip}:${proxy.port}`
      : `${proxy.ip}:${proxy.port}`

  const displayString =
    proxy.username && proxy.password
      ? `${proxy.username}:${showPassword ? proxy.password : "••••••••"}@${proxy.ip}:${proxy.port}`
      : `${proxy.ip}:${proxy.port}`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(standardCopyString)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
    } finally {
      setSavingNote(false)
    }
  }

  // Handle Dead Proxy Replacement (only allowed when proxy is dead)
  const handleReplaceDeadProxy = async () => {
    setDeadReplaceFeedback(null)
    setReplacingDeadProxy(true)
    try {
      const res = await fetch("/api/user/proxies/replace-dead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId: proxy.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setDeadReplaceFeedback({
          type: "error",
          text: data.error || "Unable to replace dead proxy. Please try again or contact support.",
        })
      } else {
        setDeadReplaceFeedback({
          type: "success",
          text: data.message || "Dead proxy replaced successfully! New working endpoint provisioned.",
        })
        setTimeout(() => {
          onRefresh?.()
        }, 1200)
      }
    } catch {
      setDeadReplaceFeedback({
        type: "error",
        text: "Network error requesting dead proxy replacement. Please try again.",
      })
    } finally {
      setReplacingDeadProxy(false)
    }
  }

  const handleAutoReplace = async () => {
    if (replacingProxy) return
    setReplacingProxy(true)
    setReplaceFeedback(null)
    try {
      const res = await fetch("/api/user/proxies/replace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId: proxy.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setReplaceFeedback({
          type: "error",
          text: data.error || "Replacement failed. Please try again or contact support.",
        })
      } else {
        setReplaceFeedback({
          type: "success",
          text: data.message || "Proxy replaced successfully! New endpoint provisioned.",
        })
        setTimeout(() => {
          onRefresh?.()
        }, 1200)
      }
    } catch (err: any) {
      setReplaceFeedback({
        type: "error",
        text: err?.message || "Network error while requesting proxy replacement.",
      })
    } finally {
      setReplacingProxy(false)
    }
  }

  const statusLabel = isRefunded
    ? `Refunded${proxy.refundAmount ? ` (KES ${proxy.refundAmount.toLocaleString()})` : ""}`
    : proxy.status === "dead"
      ? "Dead"
      : isExpired
        ? "Expired"
        : "Active"

  const isoCode = resolveCountryIso(proxy.country, proxy.countryCode)

  return (
    <Card
      className={`overflow-hidden bg-white dark:bg-black border border-slate-200 dark:border-[#22252C] rounded-xl transition-all hover:border-[#245BDB]/50 p-3 sm:p-3.5 space-y-2.5 ${
        isExpired || proxy.status === "dead" || isRefunded ? "opacity-75" : ""
      }`}
    >
      {/* Top Header: Flag + Country + Category Pill + Status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Country Flag Image with reliable fallback */}
          {isoCode && !flagError ? (
            <img
              src={`https://flagcdn.com/w40/${isoCode}.png`}
              alt={proxy.country}
              className="h-3.5 w-5 rounded-[2px] object-cover shrink-0 shadow-xs border border-slate-200/80 dark:border-zinc-700"
              onError={() => setFlagError(true)}
              loading="lazy"
            />
          ) : (
            <Globe className="h-4 w-4 text-blue-500 shrink-0" />
          )}

          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
            {proxy.country}
          </span>

          <span
            className={`text-[9px] sm:text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${
              isStatic
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                : isFb
                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
            }`}
          >
            {isStatic ? "Static ISP" : isFb ? "FB Market" : "Residential"}
          </span>

          <span className="text-[9px] font-semibold uppercase px-1 py-0.5 rounded bg-slate-100 dark:bg-[#15171C] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-[#22252C] shrink-0 hidden sm:inline-block">
            {(proxy.protocol || "HTTP").toUpperCase()}
          </span>
        </div>

        <Badge
          variant={isExpired || proxy.status === "dead" || isRefunded ? "destructive" : "default"}
          className={`text-[10px] px-2 py-0.5 font-bold shrink-0 ${
            isRefunded
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
              : proxy.status === "dead"
                ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                : !isExpired
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : ""
          }`}
        >
          {statusLabel}
        </Badge>
      </div>

      {/* Compact Monospace Credential Box + Single Standard Copy Button (0c64:0c64@34.68.187.1:61555) */}
      <div className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-[#0E1015] border border-slate-200/90 dark:border-[#22252C] rounded-lg px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <code
            className="font-mono text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate select-all"
            title={standardCopyString}
          >
            {displayString}
          </code>
          {proxy.password && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors shrink-0 p-0.5"
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Single Copy Button */}
        <Button
          type="button"
          size="sm"
          onClick={handleCopy}
          className={`h-7 px-2.5 text-xs font-bold shrink-0 rounded-md transition-all ${
            copied
              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
              : "bg-[#245BDB] hover:bg-[#1d4bb8] text-white shadow-xs"
          }`}
          title="Copy proxy as user:pass@ip:port"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 mr-1" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 mr-1" />
              Copy
            </>
          )}
        </Button>
      </div>

      {/* Replacement Strip (FB Marketplace & Residential) */}
      {!isStatic && !isExpired && !isRefunded && !Number.isNaN(purchasedAtMs) && (
        <div className="space-y-1.5">
          <div
            className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] ${
              hasReachedMaxReplacements
                ? "bg-slate-500/10 border-slate-500/20 text-slate-500 dark:text-slate-400"
                : fbReplacementEligible
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                  : "bg-blue-500/5 border-blue-500/20 text-slate-600 dark:text-slate-300"
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {hasReachedMaxReplacements ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              ) : fbReplacementEligible ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-[#3B82F6] shrink-0" />
              )}
              <span className="font-semibold truncate">
                {hasReachedMaxReplacements
                  ? `Max Replacements Reached (${currentReplacementCount}/${maxReplacementsLimit})`
                  : fbReplacementEligible
                    ? `FB Replacement Eligible (${cooldownHours === 0 ? "Now" : `${cooldownHours}h+`}) • (${currentReplacementCount}/${maxReplacementsLimit} used)`
                    : `FB Replacement in ${formatDurationRemaining(fbReplacementRemainingMs)} (${currentReplacementCount}/${maxReplacementsLimit} used)`}
              </span>
            </div>
            {fbReplacementEligible && (
              <button
                type="button"
                onClick={handleAutoReplace}
                disabled={replacingProxy}
                className="shrink-0 font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline inline-flex items-center gap-1 text-[11px] disabled:opacity-50 cursor-pointer"
              >
                {replacingProxy ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Replacing...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3 w-3" />
                    <span>Replace</span>
                  </>
                )}
              </button>
            )}
          </div>

          {replaceFeedback && (
            <div
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
                replaceFeedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                  : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
              }`}
            >
              <span className="leading-snug">{replaceFeedback.text}</span>
              <button
                type="button"
                onClick={() => setReplaceFeedback(null)}
                className="text-xs font-bold opacity-70 hover:opacity-100 shrink-0"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {/* Note Section (Compact inline) */}
      <div className="text-[11px]">
        {!editingNote ? (
          <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0">
              <StickyNote className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate italic">
                {note ? note : "No note added"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setNoteDraft(note)
                setEditingNote(true)
              }}
              className="shrink-0 font-semibold text-[#245BDB] dark:text-[#3B82F6] hover:underline text-[11px]"
            >
              {note ? "Edit" : "+ Note"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 pt-0.5">
            <Input
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              maxLength={500}
              placeholder="Add note..."
              className="h-7 text-xs bg-white dark:bg-black border-slate-200 dark:border-[#262934] rounded-md flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditingNote(false)}
              className="h-7 px-2 text-[11px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingNote}
              onClick={handleSaveNote}
              className="h-7 px-2.5 text-[11px] font-bold bg-[#245BDB] text-white"
            >
              {savingNote ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
            </Button>
          </div>
        )}
      </div>

      {/* Dead Proxy 1-Click Replace (Visible when proxy is marked dead) */}
      {!isExpired && !isRefunded && proxy.status === "dead" && (
        <div className="pt-0.5 space-y-1.5">
          <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
              <div className="min-w-0 text-left">
                <span className="text-xs font-bold text-red-600 dark:text-red-400 block leading-tight">
                  Proxy Offline / Dead
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                  Admin verified dead. Instant replacement ready.
                </span>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              disabled={replacingDeadProxy}
              onClick={handleReplaceDeadProxy}
              className="h-7 px-3 text-xs font-bold rounded-md bg-red-600 hover:bg-red-700 text-white shadow-xs shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              {replacingDeadProxy ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Replacing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3 w-3" />
                  <span>Replace Dead Proxy</span>
                </>
              )}
            </Button>
          </div>

          {deadReplaceFeedback && (
            <div
              className={`rounded-md border px-2.5 py-1.5 text-[11px] leading-tight flex items-center justify-between gap-2 ${
                deadReplaceFeedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
              }`}
            >
              <span>{deadReplaceFeedback.text}</span>
              <button
                type="button"
                onClick={() => setDeadReplaceFeedback(null)}
                className="text-xs font-bold opacity-70 hover:opacity-100 shrink-0"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {/* Proxy Actions for unexpired proxies: Live DB Replace Check & Claim Bad Proxy */}
      {!isRefunded && !isExpired && proxy.status !== "dead" && (
        <div className="pt-0.5 space-y-1.5">
          {deadReplaceFeedback && (
            <div
              className={`rounded-md border px-2.5 py-1.5 text-[11px] leading-tight flex items-center justify-between gap-2 ${
                deadReplaceFeedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {deadReplaceFeedback.type === "success" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                )}
                <span className="leading-snug">{deadReplaceFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeadReplaceFeedback(null)}
                className="text-xs font-bold opacity-70 hover:opacity-100 shrink-0"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Live Database Status Check & Replace Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={replacingDeadProxy}
              onClick={handleReplaceDeadProxy}
              className="h-7 px-2.5 text-[11px] font-bold border-slate-300 dark:border-zinc-700 hover:border-blue-500 hover:bg-blue-500/10 text-slate-800 dark:text-zinc-200 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
              title="Click to check if proxy is dead in database and replace it immediately"
            >
              {replacingDeadProxy ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-3 w-3" />
                  <span>Replace</span>
                </>
              )}
            </Button>

            {withinFiveHours && !proxy.hasRefundTicket && onClaimProxy && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onClaimProxy(proxy, "refund")}
                className="h-7 px-2 text-[11px] font-bold border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 bg-transparent rounded-md"
              >
                <AlertTriangle className="h-3 w-3 mr-1" />
                Claim Bad Proxy
              </Button>
            )}

            {proxy.hasRefundTicket && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Ticket Review Pending
              </span>
            )}
          </div>
        </div>
      )}

      {/* Footer: Compact Record ID + Purchased Timer + Expiry Timestamp */}
      <div className="pt-1.5 border-t border-slate-100 dark:border-[#1E222A] flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono font-bold text-[#3B82F6] bg-blue-500/10 px-1.5 py-0.5 rounded text-[10px]">
            #{proxy.uniqueCode || proxy.id.slice(-4)}
          </span>
          {timeSincePurchased && (
            <span
              className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-zinc-800/80 px-1.5 py-0.5 rounded text-[10px]"
              title={`Original purchase: ${new Date(proxy.purchasedAt).toLocaleString()}`}
            >
              <Clock className="h-3 w-3 text-blue-500 shrink-0" />
              Purchased {timeSincePurchased}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 font-medium">
          <Clock className="h-3 w-3 text-slate-400" />
          Expires: {formatUtcTimestamp(proxy.expiresAt)}
        </span>
      </div>
    </Card>
  )
}
