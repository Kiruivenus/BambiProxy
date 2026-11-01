"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  Bell, 
  CheckCheck, 
  RotateCw, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  Wallet,
  Globe,
  BellOff,
  Clock,
} from "lucide-react"

interface NotificationItem {
  id: string
  title: string
  message: string
  type: "info" | "success" | "warning" | "error"
  read: boolean
  createdAt: string
}

type FilterType = "all" | "unread" | "read"

export function NotificationsManager() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeFilter, setActiveFilter] = useState<FilterType>("all")
  const [searchQuery, setSearchQuery] = useState("")

  const fetchNotifications = async (isManual = false) => {
    if (isManual) setRefreshing(true)
    else setLoading(true)

    try {
      const res = await fetch("/api/user/notifications", { cache: "no-store" })
      const data = await res.json()
      if (data.success && Array.isArray(data.notifications)) {
        setNotifications(data.notifications)
      }
    } catch (err) {
      console.error("Failed to load notifications:", err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const markAllAsRead = async () => {
    try {
      const res = await fetch("/api/user/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      const data = await res.json()
      if (data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      }
    } catch (err) {
      console.error("Failed to mark all as read:", err)
    }
  }

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch("/api/user/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
      const data = await res.json()
      if (data.success) {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err)
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length
  const readCount = notifications.filter((n) => n.read).length

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === "unread" && item.read) return false
    if (activeFilter === "read" && !item.read) return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const matchTitle = item.title.toLowerCase().includes(q)
      const matchMsg = item.message.toLowerCase().includes(q)
      return matchTitle || matchMsg
    }

    return true
  })

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "success":
        return (
          <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
        )
      case "warning":
      case "error":
        return (
          <div className="h-9 w-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
        )
      case "info":
      default:
        return (
          <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-[#3B82F6] border border-blue-500/20 flex items-center justify-center shrink-0">
            <Info className="h-4.5 w-4.5" />
          </div>
        )
    }
  }

  const formatNotificationTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    let relative = ""
    if (diffMins < 1) relative = "Just now"
    else if (diffMins < 60) relative = `${diffMins}m ago`
    else if (diffHours < 24) relative = `${diffHours}h ago`
    else if (diffDays === 1) relative = "Yesterday"
    else relative = `${diffDays}d ago`

    const formattedFull = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    return { relative, formattedFull }
  }

  return (
    <div className="w-full space-y-4 sm:space-y-5">
      {/* 1. Header Hero Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
              <Bell className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight uppercase">
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0A84FF] text-white">
                    {unreadCount} Unread
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Stay updated on proxy provisioning, wallet top-ups, and security alerts
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="h-9 px-3.5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] active:scale-[0.98] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer select-none"
              >
                <CheckCheck className="h-4 w-4" />
                <span>Mark All Read</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchNotifications(true)}
              disabled={refreshing}
              title="Refresh notifications"
              className="h-9 w-9 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              <RotateCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className={`h-8 px-3.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeFilter === "all"
                ? "bg-slate-900 dark:bg-white text-white dark:text-black shadow-xs"
                : "bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>All</span>
            <span className="ml-1.5 opacity-70 text-[10px]">({notifications.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter("unread")}
            className={`h-8 px-3.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeFilter === "unread"
                ? "bg-[#245BDB] dark:bg-[#0A84FF] text-white shadow-xs"
                : "bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>Unread</span>
            <span className="ml-1.5 opacity-80 text-[10px]">({unreadCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter("read")}
            className={`h-8 px-3.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeFilter === "read"
                ? "bg-slate-900 dark:bg-white text-white dark:text-black shadow-xs"
                : "bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>Read</span>
            <span className="ml-1.5 opacity-70 text-[10px]">({readCount})</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts..."
            className="w-full h-8 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
          />
        </div>
      </div>

      {/* 3. Notification List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="py-20 text-center rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black">
            <RotateCw className="h-6 w-6 text-[#245BDB] dark:text-[#3B82F6] animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-16 sm:py-20 text-center rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-6 space-y-3">
            <div className="h-16 w-16 mx-auto rounded-full bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-400 dark:text-zinc-600 select-none">
              <BellOff className="h-8 w-8 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {activeFilter === "unread" ? "No Unread Notifications" : "No Notifications Found"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
              {activeFilter === "unread"
                ? "You're all caught up! New deposit receipts and proxy updates will appear here."
                : "You have no notification records matching your current filter."}
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const { relative, formattedFull } = formatNotificationTime(item.createdAt)

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-4.5 rounded-2xl border transition-all ${
                  !item.read
                    ? "border-blue-500/40 bg-blue-50/15 dark:bg-blue-950/10 shadow-xs"
                    : "border-slate-200 dark:border-zinc-850 bg-white dark:bg-black hover:border-slate-300 dark:hover:border-zinc-800"
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-3.5">
                  {getNotificationIcon(item.type)}

                  <div className="flex-1 min-w-0 space-y-1">
                    {/* Title + Status + Relative Time */}
                    <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <h4
                          className={`text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate ${
                            !item.read ? "font-black text-slate-900 dark:text-white" : ""
                          }`}
                        >
                          {item.title}
                        </h4>
                        {!item.read && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-[#0A84FF]/15 text-[#0A84FF] border border-[#0A84FF]/25 shrink-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0A84FF] animate-pulse" />
                            <span>New</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-400 dark:text-zinc-500">
                        <Clock className="h-3 w-3" />
                        <span title={formattedFull}>{relative}</span>
                      </div>
                    </div>

                    {/* Message Body */}
                    <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed break-words">
                      {item.message}
                    </p>

                    {/* Footer Row: Timestamp + Mark as read button */}
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-zinc-900 text-[11px]">
                      <span className="text-slate-400 dark:text-zinc-500 font-medium">
                        {formattedFull}
                      </span>

                      {!item.read ? (
                        <button
                          type="button"
                          onClick={() => markAsRead(item.id)}
                          className="font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>Mark as read</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 dark:text-zinc-600 font-semibold text-[10px] uppercase tracking-wider">
                          Read
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
