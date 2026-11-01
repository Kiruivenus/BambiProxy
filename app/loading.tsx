import { PageLoader } from "@/components/ui/infusion-spinner"

export default function RootLoading() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-[#0f1015]">
      <PageLoader
        message="Loading Bambi Proxy..."
        size="lg"
        variant="brand"
      />
    </main>
  )
}

