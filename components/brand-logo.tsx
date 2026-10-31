"use client"

import Link from "next/link"
import { useState } from "react"
import { useBranding } from "@/lib/use-branding"

interface BrandLogoProps {
  size?: "sm" | "md" | "lg"
  className?: string
  textColor?: string
}

export function BrandLogo({ size = "sm", className = "", textColor }: BrandLogoProps) {
  const { companyName, companyLogoUrl } = useBranding()
  const [isWide, setIsWide] = useState(false)
  const [imageError, setImageError] = useState(false)

  const heightClass = {
    sm: "h-8",
    md: "h-9",
    lg: "h-12",
  }[size]

  const textClass = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl md:text-3xl",
  }[size]

  const iconBoxSize = {
    sm: "h-8 w-8",
    md: "h-9 w-9",
    lg: "h-11 w-11",
  }[size]

  const iconSize = {
    sm: "h-4.5 w-4.5",
    md: "h-5 w-5",
    lg: "h-6.5 w-6.5",
  }[size]

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    if (img.naturalWidth && img.naturalHeight) {
      if (img.naturalWidth / img.naturalHeight > 1.15) {
        setIsWide(true)
      }
    }
  }

  const displayName = companyName || "BAMBI PROXY"

  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 group ${className}`}>
      {companyLogoUrl && !imageError ? (
        <div className={`flex ${heightClass} items-center justify-center flex-shrink-0`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={companyLogoUrl}
            alt={displayName}
            onLoad={handleImageLoad}
            onError={() => setImageError(true)}
            className={`${heightClass} w-auto max-w-[180px] md:max-w-[220px] object-contain flex-shrink-0 transition-all duration-300`}
          />
        </div>
      ) : (
        <div className={`flex ${iconBoxSize} items-center justify-center rounded-xl flex-shrink-0 bg-gradient-to-br from-[#1E40AF] via-[#245BDB] to-[#1677FF] text-white shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform duration-200 border border-blue-400/30`}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={iconSize}
          >
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </div>
      )}

      {(!companyLogoUrl || imageError || !isWide) && (
        <div className="flex items-center gap-1">
          <span className={`${textClass} font-black tracking-tight font-sans ${textColor || "text-slate-900 dark:text-white"}`}>
            {displayName.includes(" ") ? (
              <>
                <span>{displayName.split(" ")[0]}</span>{" "}
                <span className="text-[#245BDB] dark:text-[#3B82F6]">{displayName.split(" ").slice(1).join(" ")}</span>
              </>
            ) : (
              <span>{displayName}</span>
            )}
          </span>
        </div>
      )}
    </Link>
  )
}
