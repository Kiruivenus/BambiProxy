"use client"

import { useEffect, useState } from "react"
import { ConnectWithBambiCards, type CommunityLinks } from "@/components/connect-with-bambi-cards"
import { Share2 } from "lucide-react"

interface ConnectWithBambiSectionProps {
  initialLinks?: CommunityLinks
  enabled?: boolean
}

export function ConnectWithBambiSection({
  initialLinks = {},
  enabled = true,
}: ConnectWithBambiSectionProps) {
  const [links, setLinks] = useState<CommunityLinks>(initialLinks)
  const [isEnabled, setIsEnabled] = useState<boolean>(enabled)

  // Real-time silent background sync from /api/community
  useEffect(() => {
    let isMounted = true

    const syncCommunity = async () => {
      try {
        const res = await fetch("/api/community", { cache: "no-store" })
        if (res.ok) {
          const data = await res.json()
          if (isMounted && data.links) {
            setLinks(data.links)
            if (data.enabled !== undefined) {
              setIsEnabled(data.enabled)
            }
          }
        }
      } catch {
        // Fallback silently to initialLinks
      }
    }

    syncCommunity()
    const interval = setInterval(syncCommunity, 15000)
    const handleFocus = () => syncCommunity()
    window.addEventListener("focus", handleFocus)

    return () => {
      isMounted = false
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  // If admin turned off community modal/section from Admin Settings, hide it cleanly
  if (!isEnabled) {
    return null
  }

  return (
    <section
      aria-label="Connect With Bambi Proxy"
      className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-black p-4 sm:p-6 md:p-7 space-y-4 sm:space-y-5 transition-all shadow-xs"
    >
      {/* Header Title & Subtitle matching specifications */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100 dark:border-[#1E2330]">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg md:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Share2 className="h-5 w-5 text-[#245BDB] dark:text-[#3B82F6]" />
            CONNECT WITH BAMBI PROXY
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium">
            Stay connected with us through our official marketing and social media platforms.
          </p>
        </div>
        <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-[#121622] text-slate-600 dark:text-zinc-400 text-xs font-semibold self-start sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Official Channels
        </div>
      </div>

      {/* 2×2 Clickable Marketing Cards Grid */}
      <ConnectWithBambiCards links={links} />
    </section>
  )
}

