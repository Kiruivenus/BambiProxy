"use client"

import { useRef, useState, useCallback } from "react"

interface UseAdminPollingOptions {
  intervalMs?: number
  enabled?: boolean
  isPaused?: boolean
}

export function useAdminPolling(
  callback: (silent: boolean) => Promise<any> | void,
  _options: UseAdminPollingOptions = {}
) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const isExecutingRef = useRef(false)
  const callbackRef = useRef(callback)

  callbackRef.current = callback

  const trigger = useCallback(
    async (silent = true) => {
      if (isExecutingRef.current) return
      isExecutingRef.current = true
      setIsRefreshing(true)
      try {
        await callbackRef.current(silent)
        setLastUpdated(new Date())
      } catch (err) {
        console.error("Admin refresh error:", err)
      } finally {
        setIsRefreshing(false)
        isExecutingRef.current = false
      }
    },
    []
  )

  // Background polling (setInterval) and window focus auto-sync listeners
  // have been completely removed to prevent background resource burn.
  // Data is loaded on page load or when the user clicks the manual refresh button.

  return {
    isRefreshing,
    lastUpdated,
    refresh: () => trigger(false),
    silentRefresh: () => trigger(true),
  }
}
