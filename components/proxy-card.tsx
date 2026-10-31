"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Copy, Check, Clock, Eye, EyeOff, Server, Globe } from "lucide-react"

interface ProxyCardProps {
  proxy: {
    id: string
    ip: string
    port: number
    username?: string
    password?: string
    country: string
    countryCode: string
    category?: "residential" | "static_isp" | string
    city?: string
    state?: string
    protocol?: string
    expiresAt: string
    purchasedAt: string
    status?: "available" | "expired" | "dead"
    uniqueCode?: string
  }
  isExpired?: boolean
}

export function ProxyCard({ proxy, isExpired = false }: ProxyCardProps) {
  const [copiedFormat, setCopiedFormat] = useState<"url" | "colon" | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const expiresAt = new Date(proxy.expiresAt)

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

  const isStatic = proxy.category === "static_isp"
  const statusLabel = proxy.status === "dead" ? "Offline" : isExpired ? "Expired" : "Active"

  return (
    <Card
      className={`overflow-hidden bg-white dark:bg-[#0B0D12] border border-slate-200 dark:border-[#181D29] rounded-2xl transition-all hover:border-[#245BDB]/50 ${
        isExpired || proxy.status === "dead" ? "opacity-65" : ""
      }`}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            {isStatic ? (
              <Server className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <Globe className="h-4 w-4 text-[#3B82F6] shrink-0" />
            )}
            <span className="truncate">{proxy.country}</span>
            {proxy.city && <span className="text-xs font-normal text-slate-400">({proxy.city})</span>}
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20">
              {isStatic ? "Static ISP" : "Residential"}
            </span>
            <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#11151D] text-slate-500 dark:text-slate-400">
              {(proxy.protocol || "HTTP/SOCKS5").toUpperCase()}
            </span>
          </div>
        </div>

        <Badge
          variant={isExpired || proxy.status === "dead" ? "destructive" : "default"}
          className={
            !isExpired && proxy.status !== "dead"
              ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/20"
              : ""
          }
        >
          {statusLabel}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Masked Credential Box */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#11151D] border border-slate-200 dark:border-[#181D29] p-3 space-y-2">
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
          <code className="block font-mono text-xs font-semibold break-all text-slate-800 dark:text-slate-200">
            {maskedString}
          </code>

          {!isExpired && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyFormat("colon")}
                className="h-7 text-[11px] font-bold bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] hover:border-[#245BDB]"
              >
                {copiedFormat === "colon" ? (
                  <>
                    <Check className="h-3 w-3 mr-1 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 mr-1" />
                    IP:Port:U:P
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyFormat("url")}
                className="h-7 text-[11px] font-bold bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] hover:border-[#245BDB]"
              >
                {copiedFormat === "url" ? (
                  <>
                    <Check className="h-3 w-3 mr-1 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 mr-1" />
                    U:P@IP:Port
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Metadata Footer */}
        <div className="flex items-center justify-between pt-1 text-xs">
          {proxy.uniqueCode ? (
            <span className="font-mono font-bold text-[#3B82F6] bg-blue-500/10 px-2 py-0.5 rounded text-[11px]">
              #{proxy.uniqueCode}
            </span>
          ) : (
            <span />
          )}

          <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="h-3 w-3" />
            {(() => {
              const year = expiresAt.getUTCFullYear()
              const month = String(expiresAt.getUTCMonth() + 1).padStart(2, "0")
              const day = String(expiresAt.getUTCDate()).padStart(2, "0")
              const hours = String(expiresAt.getUTCHours()).padStart(2, "0")
              const minutes = String(expiresAt.getUTCMinutes()).padStart(2, "0")
              return `${month}/${day}/${year} ${hours}:${minutes} UTC`
            })()}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
