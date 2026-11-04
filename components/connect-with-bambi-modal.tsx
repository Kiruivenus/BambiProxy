"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { X } from "lucide-react"
import { ConnectWithBambiCards, type CommunityLinks } from "@/components/connect-with-bambi-cards"

interface ConnectWithBambiModalProps {
  show?: boolean
  dailyLimit?: number
  links?: CommunityLinks
}

const STORAGE_KEY = "bambiproxy_community_modal_tracker"
const COOLDOWN_MS = 25 * 1000 // 25s cooldown between consecutive popups

function getTodayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`
}

interface ModalTracker {
  day: string
  count: number
  lastDismissedAt: number
}

function getStoredTracker(): ModalTracker {
  const today = getTodayKey()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.day === today) {
        return {
          day: today,
          count: typeof parsed.count === "number" ? parsed.count : 0,
          lastDismissedAt: typeof parsed.lastDismissedAt === "number" ? parsed.lastDismissedAt : 0,
        }
      }
    }
  } catch {}
  return { day: today, count: 0, lastDismissedAt: 0 }
}

function incrementModalCount(): ModalTracker {
  const today = getTodayKey()
  const current = getStoredTracker()
  const updated: ModalTracker = {
    day: today,
    count: current.count + 1,
    lastDismissedAt: Date.now(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {}
  return updated
}

function recordDismissal() {
  const today = getTodayKey()
  const current = getStoredTracker()
  const updated: ModalTracker = {
    ...current,
    day: today,
    lastDismissedAt: Date.now(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {}
}

export function ConnectWithBambiModal({
  show = false,
  dailyLimit = 1,
  links = {},
}: ConnectWithBambiModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const maxLimit = Math.max(1, Number(dailyLimit) || 1)
  const lastScrollTriggerRef = useRef<number>(0)

  const handleDismiss = useCallback(() => {
    recordDismissal()
    setIsOpen(false)
  }, [])

  // 1. Dashboard Visit Trigger:
  // Shows modal when customer opens the dashboard if daily limit has not been reached
  useEffect(() => {
    if (!show) return

    const tracker = getStoredTracker()
    if (tracker.count >= maxLimit) return

    // Do not pop up immediately if dismissed just a few moments ago
    if (tracker.lastDismissedAt && Date.now() - tracker.lastDismissedAt < COOLDOWN_MS) {
      return
    }

    const timer = setTimeout(() => {
      const currentTracker = getStoredTracker()
      if (currentTracker.count < maxLimit) {
        setIsOpen(true)
        incrementModalCount()
      }
    }, 1200)

    return () => clearTimeout(timer)
  }, [show, maxLimit])

  // 2. Scroll Trigger:
  // Pops up as customer scrolls through dashboard (e.g. past 250px) up to dailyLimit times
  useEffect(() => {
    if (!show) return

    const handleScroll = () => {
      if (isOpen) return

      const tracker = getStoredTracker()
      if (tracker.count >= maxLimit) return

      // Must have scrolled past 250px
      if (window.scrollY < 250) return

      const now = Date.now()
      // Respect cooldown since last dismissal
      if (tracker.lastDismissedAt && now - tracker.lastDismissedAt < COOLDOWN_MS) {
        return
      }

      // Throttle scroll triggers
      if (now - lastScrollTriggerRef.current < COOLDOWN_MS) {
        return
      }

      lastScrollTriggerRef.current = now
      setIsOpen(true)
      incrementModalCount()
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [show, maxLimit, isOpen])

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
