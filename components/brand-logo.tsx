"use client"

import Link from "next/link"
import { useBranding } from "@/lib/use-branding"

interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  className?: string
  imgClassName?: string
  textColor?: string
}

export function BrandLogo({
  size = "md",
  className = "",
  imgClassName = "",
  textColor,
}: BrandLogoProps) {
  const { companyName } = useBranding()
  const displayName = companyName || "Bambi Proxy"
  const forceDarkSurface = Boolean(textColor && textColor.includes("white"))

  const sizeClass = {
    xs: "h-8 sm:h-9",
    sm: "h-10 sm:h-11",
    md: "h-11 sm:h-12 md:h-[50px]",
    lg: "h-14 sm:h-16 md:h-[68px]",
    xl: "h-20 sm:h-24 md:h-[100px]",
  }[size] || "h-11 sm:h-12 md:h-[50px]"

  const baseImgClasses = `${sizeClass} w-auto max-w-none object-contain select-none transition-opacity duration-200 group-hover:opacity-90 shrink-0 ${imgClassName}`

  return (
    <Link
      href="/"
      className={`inline-flex items-center shrink-0 group ${className}`}
      aria-label={displayName}
    >
      {forceDarkSurface ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src="/logo-dark.png"
          alt={displayName}
          className={baseImgClasses}
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-light.png"
            alt={displayName}
            className={`block dark:hidden ${baseImgClasses}`}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png"
            alt={displayName}
            className={`hidden dark:block ${baseImgClasses}`}
          />
        </>
      )}
    </Link>
  )
}
