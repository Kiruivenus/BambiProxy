import { PageLoader } from "@/components/ui/infusion-spinner"

export default function DashboardLoading() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center">
      <PageLoader
        message="Loading Dashboard..."
        size="md"
        variant="brand"
      />
    </div>
  )
}

