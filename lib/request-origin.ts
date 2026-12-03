import type { NextRequest } from "next/server"

function isInternalHost(host: string): boolean {
  const lower = host.toLowerCase()
  return lower.startsWith("0.0.0.0") || lower.startsWith("127.0.0.1")
}

/**
 * Resolves the public-facing origin (protocol + host) for redirects and OAuth callbacks.
 * Behind reverse proxies like Hostinger, `request.nextUrl.origin` and `request.url`
 * can resolve to the internal bind address (`0.0.0.0:3000`).
 */
export function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
  const hostHeader = request.headers.get("host")?.split(",")[0]?.trim()
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()

  const candidateHost =
    (forwardedHost && !isInternalHost(forwardedHost) ? forwardedHost : null) ||
    (hostHeader && !isInternalHost(hostHeader) ? hostHeader : null)

  if (candidateHost) {
    const isLocal = candidateHost.startsWith("localhost") || candidateHost.startsWith("127.0.0.1")
    const proto = forwardedProto || (isLocal ? "http" : "https")
    return `${proto}://${candidateHost}`
  }

  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "")
  if (configuredUrl) {
    return configuredUrl
  }

  return request.nextUrl.origin
}
