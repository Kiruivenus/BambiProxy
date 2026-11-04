"use client"

/**
 * Universal client-side cache helper for the Admin Console.
 * Ensures instant tab navigation and seamless background synchronization
 * without disruptive full-page loading spinners.
 */

export function getAdminCache<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const raw = localStorage.getItem(`bambi_admin_cache_${key}`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed !== undefined && parsed !== null ? parsed : fallback
  } catch {
    return fallback
  }
}

export function setAdminCache<T>(key: string, data: T): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(`bambi_admin_cache_${key}`, JSON.stringify(data))
  } catch {
    // Quota exceeded or private browsing restrictions
  }
}

export function hasAdminCache(key: string): boolean {
  if (typeof window === "undefined") return false
  try {
    const item = localStorage.getItem(`bambi_admin_cache_${key}`)
    if (!item) return false
    const parsed = JSON.parse(item)
    if (Array.isArray(parsed)) return parsed.length > 0
    if (typeof parsed === "object" && parsed !== null) return Object.keys(parsed).length > 0
    return true
  } catch {
    return false
  }
}

