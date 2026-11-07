"use client"

import { useEffect, useRef, useState, useCallback } from "react"

interface UseAdminPollingOptions {
  intervalMs?: number
  enabled?: boolean
  isPaused?: boolean
}

export function useAdminPolling(
  callback: (silent: boolean) => Promise<any> | void,
  { intervalMs = 60000, enabled = true, isPaused = false }: UseAdminPollingOptions = {}
) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const isExecutingRef = useRef(false)
  const callbackRef = useRef(callback)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const trigger = useCallback(
    async (silent = true) => {
      if (isExecutingRef.current) return
      isExecutingRef.current = true
      setIsRefreshing(true)
      try {
        await callbackRef.current(silent)
        setLastUpdated(new Date())
      } catch (err) {
        console.error("Admin polling sync error:", err)
      } finally {
        setIsRefreshing(false)
        isExecutingRef.current = false
      }
    },
    []
  )

  useEffect(() => {
    if (!enabled || isPaused) return

    const intervalId = setInterval(() => {
      // Avoid network requests when browser tab is inactive / hidden
      if (typeof document !== "undefined" && document.hidden) return
      trigger(true)
    }, intervalMs)

    // Window focus / tab visibility change: refresh immediately when returning to tab
    const handleVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && !document.hidden && !isPaused && enabled) {
        trigger(true)
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("focus", handleVisibilityOrFocus)
      document.addEventListener("visibilitychange", handleVisibilityOrFocus)
    }

    return () => {
      clearInterval(intervalId)
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", handleVisibilityOrFocus)
        document.removeEventListener("visibilitychange", handleVisibilityOrFocus)
      }
    }
  }, [enabled, isPaused, intervalMs, trigger])

  return {
    isRefreshing,
    lastUpdated,
    refresh: () => trigger(false),
    silentRefresh: () => trigger(true),
  }
}

