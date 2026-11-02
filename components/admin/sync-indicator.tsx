"use client"

import { RefreshCw } from "lucide-react"

interface SyncIndicatorProps {
  isRefreshing: boolean
  onRefresh?: () => void
  label?: string
  className?: string
  lastUpdated?: Date | null
}

export function SyncIndicator({
  isRefreshing,
  onRefresh,
  label,
  className = "",
  lastUpdated,
}: SyncIndicatorProps) {
  return (
    <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
      {onRefresh ? (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          title={
            lastUpdated
              ? `Live background sync active • Last updated: ${lastUpdated.toLocaleTimeString()} • Click to refresh now`
              : "Live background sync active • Click to refresh now"
          }
          className="group inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 bg-slate-100/70 hover:bg-slate-200/80 dark:bg-[#151820] dark:hover:bg-[#1E222D] border border-slate-200/80 dark:border-[#22252C] transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
        >
          <RefreshCw
            className={`h-3 w-3 shrink-0 text-[#245BDB] dark:text-[#3B82F6] transition-transform ${
              isRefreshing ? "animate-spin" : "group-hover:rotate-180 duration-500"
            }`}
          />
          <span className="hidden sm:inline">
            {isRefreshing ? "Syncing..." : label || "Live Sync"}
          </span>
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
        </button>
      ) : (
        <span
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-500 dark:text-zinc-400 bg-slate-100/60 dark:bg-[#151820] border border-slate-200/60 dark:border-[#22252C]"
          title="Auto-refresh active"
        >
          <RefreshCw
            className={`h-3 w-3 text-[#245BDB] dark:text-[#3B82F6] ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
          <span className="text-[10px]">
            {isRefreshing ? "Syncing..." : label || "Live"}
          </span>
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
        </span>
      )}
    </div>
  )
}

