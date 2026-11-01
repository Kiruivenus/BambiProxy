import { PageLoader } from "@/components/ui/infusion-spinner"

export default function PricingLoading() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center">
      <PageLoader
        message="Loading Proxy Pricing..."
        size="md"
        variant="brand"
      />
    </div>
  )
}

