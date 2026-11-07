"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"

export function NotificationsDropdown() {
  const [unreadCount, setUnreadCount] = useState<number>(0)

  const fetchUnreadCount = async () => {
    if (typeof document !== "undefined" && document.hidden) return
    try {
      const res = await fetch("/api/user/notifications")
      const data = await res.json()
      if (data.success && Array.isArray(data.notifications)) {
        const count = data.notifications.filter((n: any) => !n.read).length
        setUnreadCount(count)
      }
    } catch {
      // silently ignore network errors
    }
  }

  useEffect(() => {
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 90000)
    const handleFocus = () => fetchUnreadCount()
    window.addEventListener("focus", handleFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [])

  return (
    <Link
      href="/dashboard/notifications"
      aria-label="Notifications"
      title={unreadCount > 0 ? `${unreadCount} unread notifications — View all` : "Notifications"}
      className="relative h-9 w-9 rounded-xl border border-slate-200 dark:border-[#2A2E37] bg-slate-50 dark:bg-black hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-600 dark:text-[#D1D5DB] flex items-center justify-center transition-all cursor-pointer outline-none shrink-0"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#0A84FF] text-white font-extrabold text-[9px] border-2 border-white dark:border-black animate-in zoom-in-50 duration-200">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  )
}
