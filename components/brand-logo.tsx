"use client"

import Link from "next/link"
import { useBranding } from "@/lib/use-branding"

interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
  textColor?: string
}

export function BrandLogo({ size = "sm", className = "", textColor }: BrandLogoProps) {
  const { companyName } = useBranding()
  const displayName = companyName || "Bambi Proxy"
  const forceDarkSurface = Boolean(textColor && textColor.includes("white"))

  const sizeClass = {
    xs: "h-6 sm:h-7",
    sm: "h-8 sm:h-9",
    md: "h-10 sm:h-11",
    lg: "h-12 sm:h-14",
  }[size]

  return (
    <Link href="/" className={`inline-flex items-center shrink-0 group ${className}`} aria-label={displayName}>
      {forceDarkSurface ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src="/logo-dark.png"
          alt={displayName}
          className={`${sizeClass} w-auto object-contain select-none transition-opacity duration-200 group-hover:opacity-90`}
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-light.png"
            alt={displayName}
            className={`block dark:hidden ${sizeClass} w-auto object-contain select-none transition-opacity duration-200 group-hover:opacity-90`}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png"
            alt={displayName}
            className={`hidden dark:block ${sizeClass} w-auto object-contain select-none transition-opacity duration-200 group-hover:opacity-90`}
          />
        </>
      )}
    </Link>
  )
}
