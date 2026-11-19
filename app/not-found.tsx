import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 text-white text-center">
      <div className="max-w-md w-full space-y-4">
        <h1 className="text-6xl font-black text-blue-500 tracking-tight">404</h1>
        <h2 className="text-xl sm:text-2xl font-bold">Page Not Found</h2>
        <p className="text-slate-400 text-xs sm:text-sm">
          The requested page does not exist or has been moved.
        </p>
        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors shadow-lg"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  )
}
