import { PageLoader } from "@/components/ui/infusion-spinner"

export default function TopupLoading() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center">
      <PageLoader
        message="Loading Wallet & Top-up..."
        size="md"
        variant="brand"
      />
    </div>
  )
}

