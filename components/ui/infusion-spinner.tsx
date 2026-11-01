"use client"

import React from "react"
import { cn } from "@/lib/utils"

export interface InfusionSpinnerProps extends React.SVGProps<SVGSVGElement> {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number
  variant?: "brand" | "infusionsoft" | "blue" | "amber" | "monochrome"
  className?: string
  speed?: number // duration in seconds, default 0.85
}

const SIZE_MAP = {
  xs: 20,
  sm: 32,
  md: 48,
  lg: 72,
  xl: 96,
}

export function InfusionSpinner({
  size = "md",
  variant = "brand",
  speed = 0.85,
  className,
  style,
  ...props
}: InfusionSpinnerProps) {
  const pixelSize = typeof size === "number" ? size : SIZE_MAP[size] || 48
  // SVG height proportional to 115/135 aspect ratio (~0.852)
  const pixelHeight = Math.round(pixelSize * (115 / 135))

  // Color configurations based on variants
  const colorMap = {
    brand: {
      facet1: "#22c55e", // Primary Emerald Green
      facet2: "currentColor", // Theme text color / contrast
      facet3: "#16a34a", // Deep Green
      facet4: "currentColor",
      opacity1: 0.95,
      opacity2: 0.45,
      opacity3: 0.95,
      opacity4: 0.45,
      glow: "drop-shadow(0 0 10px rgba(34, 197, 94, 0.35))",
    },
    infusionsoft: {
      facet1: "#6BB327", // Original Brad Hoen / Infusionsoft green
      facet2: "#FFFFFF",
      facet3: "#6BB327",
      facet4: "#FFFFFF",
      opacity1: 0.95,
      opacity2: 0.55,
      opacity3: 0.95,
      opacity4: 0.55,
      glow: "drop-shadow(0 0 8px rgba(107, 179, 39, 0.35))",
    },
    blue: {
      facet1: "#2E90FA", // Facebook Marketplace Blue
      facet2: "currentColor",
      facet3: "#175CD3",
      facet4: "currentColor",
      opacity1: 0.95,
      opacity2: 0.45,
      opacity3: 0.95,
      opacity4: 0.45,
      glow: "drop-shadow(0 0 10px rgba(46, 144, 250, 0.35))",
    },
    amber: {
      facet1: "#F59E0B", // ISP Amber
      facet2: "currentColor",
      facet3: "#D97706",
      facet4: "currentColor",
      opacity1: 0.95,
      opacity2: 0.45,
      opacity3: 0.95,
      opacity4: 0.45,
      glow: "drop-shadow(0 0 10px rgba(245, 158, 11, 0.35))",
    },
    monochrome: {
      facet1: "currentColor",
      facet2: "currentColor",
      facet3: "currentColor",
      facet4: "currentColor",
      opacity1: 0.9,
      opacity2: 0.4,
      opacity3: 0.9,
      opacity4: 0.4,
      glow: "none",
    },
  }

  const c = colorMap[variant] || colorMap.brand
  const dur = `${speed}s`
  const d1 = `-${speed * 0.5}s`
  const d2 = `-${speed * 0.25}s`
  const d3 = `0s`
  const d4 = `${speed * 0.25}s`

  return (
    <svg
      role="status"
      aria-label="Loading..."
      viewBox="0 0 135 115"
      width={pixelSize}
      height={pixelHeight}
      className={cn("inline-block shrink-0 select-none", className)}
      style={{
        filter: c.glow,
        ...style,
      }}
      {...props}
    >
      {/* Facet 1 */}
      <polygon fill={c.facet1} opacity={c.opacity1}>
        <animate
          dur={dur}
          begin={d1}
          fill="remove"
          repeatCount="indefinite"
          attributeName="points"
          values="65,0 65,0 65,50 65,50; 0,40 65,0 65,50 0,90; 0,40 65,0 65,50 0,90; 0,40 0,40 0,90 0,90; 0,40 0,40 0,90 0,90"
          calcMode="spline"
          keySplines="0 0 .5 1;0 0 .5 1;0 0 .5 1;0 0 .5 1"
        />
      </polygon>

      {/* Facet 2 */}
      <polygon fill={c.facet2} opacity={c.opacity2}>
        <animate
          dur={dur}
          begin={d2}
          fill="remove"
          repeatCount="indefinite"
          attributeName="points"
          values="0,40 0,40 0,90 0,90; 0,40 70,65 70,115 0,90; 0,40 70,65 70,115 0,90; 70,65 70,65 70,115 70,115; 70,65 70,65 70,115 70,115"
          calcMode="spline"
          keySplines=".5 0 1 1;.5 0 1 1;.5 0 1 1;.5 0 1 1"
        />
      </polygon>

      {/* Facet 3 */}
      <polygon fill={c.facet3} opacity={c.opacity3}>
        <animate
          dur={dur}
          begin={d3}
          fill="remove"
          repeatCount="indefinite"
          attributeName="points"
          values="70,65 70,65 70,115 70,115; 70,65 135,25 135,75 70,115; 70,65 135,25 135,75 70,115; 135,25 135,25 135,75 135,75; 135,25 135,25 135,75 135,75"
          calcMode="spline"
          keySplines="0 0 .5 1;0 0 .5 1;0 0 .5 1;0 0 .5 1"
        />
      </polygon>

      {/* Facet 4 */}
      <polygon fill={c.facet4} opacity={c.opacity4}>
        <animate
          dur={dur}
          begin={d4}
          fill="remove"
          repeatCount="indefinite"
          attributeName="points"
          values="135,25 135,25 135,75 135,75; 65,0 135,25 135,75 65,50; 65,0 135,25 135,75 65,50; 65,0 65,0 65,50 65,50; 65,0 65,0 65,50 65,50"
          calcMode="spline"
          keySplines=".5 0 1 1;.5 0 1 1;.5 0 1 1;.5 0 1 1"
        />
      </polygon>
    </svg>
  )
}

/**
 * Centered page or section loader container with subtle backdrop & optional message
 */
export interface PageLoaderProps {
  message?: string
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number
  variant?: "brand" | "infusionsoft" | "blue" | "amber" | "monochrome"
  fullscreen?: boolean
  className?: string
}

export function PageLoader({
  message = "Loading...",
  size = "lg",
  variant = "brand",
  fullscreen = false,
  className,
}: PageLoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 transition-all duration-300",
        fullscreen
          ? "fixed inset-0 z-50 bg-[#0f1015]/80 backdrop-blur-md"
          : "min-h-[220px] w-full py-12",
        className
      )}
    >
      <div className="relative flex items-center justify-center p-3 rounded-2xl bg-white/5 dark:bg-white/[0.03] border border-white/10 shadow-2xl">
        <InfusionSpinner size={size} variant={variant} />
      </div>
      {message && (
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-slate-400 dark:text-slate-300 animate-pulse">
          {message}
        </p>
      )}
    </div>
  )
}

