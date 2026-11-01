import React from "react"
import { InfusionSpinner, PageLoader, InfusionSpinnerProps, PageLoaderProps } from "./infusion-spinner"

export function Spinner({
  className,
  size = "sm",
  variant = "brand",
  ...props
}: InfusionSpinnerProps) {
  return (
    <InfusionSpinner
      className={className}
      size={size}
      variant={variant}
      {...props}
    />
  )
}

export { InfusionSpinner, PageLoader }
export type { InfusionSpinnerProps, PageLoaderProps }
