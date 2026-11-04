import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Send } from "lucide-react"
import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { ReviewsMarqueeSection } from "@/components/reviews-marquee"
import { PartnersMarquee } from "@/components/partners-marquee"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Customer Reviews & Ratings (4.9/5) | Bambi Proxy",
  description:
    "Read 1,480+ authentic customer reviews and ratings for Bambi Proxy. Verified feedback on residential, static ISP, and Facebook Marketplace proxy performance, speed, and automated M-Pesa delivery.",
  keywords: [
    "bambi proxy reviews",
    "bambiproxy review",
    "is bambi proxy legit",
    "bambi proxy ratings",
    "best proxy service reviews",
  ],
  alternates: { canonical: "https://bambiproxy.com/reviews" },
  openGraph: {
    title: "Customer Reviews & Ratings (4.9/5) | Bambi Proxy",
    description: "Read 1,480+ verified customer reviews for Bambi Proxy.",
    url: "https://bambiproxy.com/reviews",
    type: "website",
  },
}

export default function ReviewsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black text-slate-900 dark:text-white font-sans transition-colors">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-16">
        <ReviewsMarqueeSection
          heading="People love using Bambi Proxy"
          showBorderBottom
        />

        <PartnersMarquee />

        {/* CTA Section */}
        <section className="py-16 sm:py-20 bg-white dark:bg-black border-b border-slate-200 dark:border-[#181D29]">
          <div className="container mx-auto px-4 max-w-3xl text-center">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
              Experience Fast, Reliable Proxies Today
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[#9CA3AF] max-w-xl mx-auto mb-8">
              Deploy residential and static ISP endpoints in seconds with instant M-Pesa, Wallet, or Litecoin checkout and 24/7 human support.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Button
                size="lg"
                className="w-full sm:w-auto h-12 px-8 text-xs font-bold uppercase tracking-wider bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl shadow-lg shadow-blue-600/25"
                asChild
              >
                <Link href="/buy">
                  Browse Proxy Catalog
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-12 px-8 text-xs font-bold uppercase tracking-wider border-slate-200 dark:border-[#1E2025] bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-900 dark:text-white rounded-xl"
                asChild
              >
                <Link href="/register">Create Account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white dark:bg-black py-10 text-xs text-slate-500 dark:text-slate-400">
        <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Pricing
            </Link>
            <Link href="/refund-policy" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Refund Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Terms
            </Link>
            <a
              href="https://t.me/bambiproxy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#245BDB] dark:hover:text-[#3B82F6] inline-flex items-center gap-1"
            >
              <Send className="h-3 w-3" />
              <span>Telegram</span>
            </a>
          </div>
          <div>&copy; {new Date().getFullYear()} Bambi Proxy</div>
        </div>
      </footer>
    </div>
  )
}

