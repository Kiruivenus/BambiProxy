"use client"

import { useEffect, useState } from "react"
import { X, Sparkles } from "lucide-react"
import { ConnectWithBambiCards, type CommunityLinks } from "@/components/connect-with-bambi-cards"

interface ConnectWithBambiModalProps {
  show?: boolean
  links?: CommunityLinks
}

export function ConnectWithBambiModal({ show = false, links = {} }: ConnectWithBambiModalProps) {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!show) return

    // Check last dismissed timestamp from localStorage
    const lastDismissedStr = localStorage.getItem("bambiproxy_community_modal_last_dismissed")

    if (lastDismissedStr) {
      const lastDismissed = parseInt(lastDismissedStr, 10)
      const oneDayInMs = 24 * 60 * 60 * 1000

      // If 24 hours haven't passed, do not show the modal
      if (Date.now() - lastDismissed < oneDayInMs) {
        return
      }
    }

    // Delay showing slightly for a smooth, natural entry feel
    const timer = setTimeout(() => {
      setIsOpen(true)
    }, 1200)
    return () => clearTimeout(timer)
  }, [show])

  const handleDismiss = () => {
    localStorage.setItem("bambiproxy_community_modal_last_dismissed", Date.now().toString())
    setIsOpen(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-[#0B0D13] border border-slate-200 dark:border-[#1E2433] rounded-3xl p-5 sm:p-7 md:p-8 max-w-2xl w-full shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-300">
        
        {/* Top-Right Dismiss Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 transition-colors p-2 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header Title & Subtitle */}
        <div className="text-center max-w-xl mx-auto mb-6 sm:mb-7 pr-8 sm:pr-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[#245BDB] dark:text-[#60A5FA] text-xs font-bold uppercase tracking-wider mb-2.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Official Community</span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
            CONNECT WITH BAMBI PROXY
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-medium mt-1.5 leading-relaxed">
            Stay connected with us through our official marketing and social media platforms.
          </p>
        </div>

        {/* 2x2 Marketing Cards */}
        <div className="max-h-[65vh] overflow-y-auto no-scrollbar pr-1">
          <ConnectWithBambiCards links={links} onCardClick={handleDismiss} />
        </div>

        {/* Footer Dismiss Action */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1C202C] flex items-center justify-center">
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs sm:text-sm font-bold text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer py-1.5 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800/60"
          >
            Maybe Later
          </button>
        </div>

      </div>
    </div>
  )
}

