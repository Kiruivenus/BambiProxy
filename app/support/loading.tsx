import { PageLoader } from "@/components/ui/infusion-spinner"

export default function SupportLoading() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center">
      <PageLoader
        message="Loading Support Center..."
        size="md"
        variant="brand"
      />
    </div>
  )
}

