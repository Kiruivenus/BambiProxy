"use client"

import { useEffect, useState, useCallback } from "react"
import { X } from "lucide-react"
import { ConnectWithBambiCards, type CommunityLinks } from "@/components/connect-with-bambi-cards"

interface ConnectWithBambiModalProps {
  show?: boolean
  links?: CommunityLinks
}

const STORAGE_KEY = "bambiproxy_community_modal_last_dismissed"
const ONE_DAY_MS = 24 * 60 * 60 * 1000

export function ConnectWithBambiModal({ show = false, links = {} }: ConnectWithBambiModalProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleDismiss = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, Date.now().toString())
    } catch {}
    setIsOpen(false)
  }, [])

  useEffect(() => {
    if (!show) return

    // 24-Hour Cooldown Check: Do not display if dismissed within the last 24 hours
    try {
      const lastDismissedStr = localStorage.getItem(STORAGE_KEY)
      if (lastDismissedStr) {
        const lastDismissed = parseInt(lastDismissedStr, 10)
        if (!isNaN(lastDismissed) && Date.now() - lastDismissed < ONE_DAY_MS) {
          return
        }
      }
    } catch {}

    // Gentle appearance after short delay
    const timer = setTimeout(() => {
      setIsOpen(true)
    }, 1000)

    return () => clearTimeout(timer)
  }, [show])

  // Handle ESC key to dismiss modal
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismiss()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, handleDismiss])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss()
      }}
    >
      <div className="bg-white dark:bg-[#0D0F16] border border-slate-200 dark:border-[#1E2433] rounded-3xl p-4 sm:p-5 max-w-lg w-full shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Top Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3.5 right-3.5 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Subtitle / Header matching Image 3 */}
        <div className="mb-3 pr-7">
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
            Stay connected with us through our official marketing and social media platforms.
          </p>
        </div>

        {/* 2x2 Clean Cards Grid matching Image 3 */}
        <ConnectWithBambiCards links={links} onCardClick={handleDismiss} />
      </div>
    </div>
  )
}
