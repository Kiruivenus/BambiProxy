import { PublicNavBar } from "@/components/public-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Mail, MessageCircle, Send, Clock, ArrowRight } from "lucide-react"
import Link from "next/link"

export const metadata = {
  title: "Contact Bambi Proxy | 24/7 Technical Support & Sales Desk",
  description: "Get in touch with the official Bambi Proxy customer service and engineering teams via Telegram, WhatsApp, and email support.",
  alternates: { canonical: "https://bambiproxy.com/contact" },
  openGraph: {
    title: "Contact Bambi Proxy | 24/7 Support",
    description: "Connect with the Bambi Proxy technical support and sales team.",
    url: "https://bambiproxy.com/contact",
    type: "website",
  },
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-slate-900 dark:text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-[#245BDB] dark:text-[#1677FF] px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
              Customer Support
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-sans text-slate-900 dark:text-white">
              Contact{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#245BDB] via-[#1677FF] to-[#3B82F6]">
                Bambi Proxy
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Our engineering and customer support engineers are available 24/7 to assist with proxy setup, payments, and custom volume orders.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-[#245BDB] mb-3">
                  <Send className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Telegram Support</CardTitle>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Fastest response channel for live proxy diagnostics, billing assistance, and announcements.
                </p>
              </CardHeader>
              <CardContent>
                <a href="https://t.me/bambiproxy" target="_blank" rel="noopener noreferrer">
                  <Button className="w-full text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-lg">
                    Open Telegram
                  </Button>
                </a>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">WhatsApp Direct</CardTitle>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Direct message our support desk for M-Pesa payment confirmations and urgent inquiries.
                </p>
              </CardHeader>
              <CardContent>
                <Link href="/support">
                  <Button
                    variant="outline"
                    className="w-full text-xs font-semibold rounded-lg border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-900"
                  >
                    Connect WhatsApp
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] text-slate-900 dark:text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 mb-3">
                  <Mail className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Official Email</CardTitle>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  For corporate billing, large custom allocations, partnerships, and legal inquiries.
                </p>
              </CardHeader>
              <CardContent>
                <a href="mailto:support@bambiproxy.com">
                  <Button
                    variant="outline"
                    className="w-full text-xs font-semibold rounded-lg border-slate-200 dark:border-[#181D29] bg-white dark:bg-black text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-900"
                  >
                    support@bambiproxy.com
                  </Button>
                </a>
              </CardContent>
            </Card>
          </div>

          <div className="p-8 rounded-2xl bg-white dark:bg-black border border-slate-200 dark:border-[#181D29] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-[#245BDB] dark:text-blue-400 text-xs font-bold uppercase tracking-wider">
                <Clock className="h-4 w-4" />
                <span>Existing Customer?</span>
              </div>
              <h3 className="text-xl font-bold font-sans text-slate-900 dark:text-white">Open an In-Dashboard Support Ticket</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl">
                Logged-in clients can open tracked technical tickets tied directly to specific proxy IP orders for immediate replacement or review.
              </p>
            </div>
            <Link href="/dashboard" className="shrink-0">
              <Button className="h-11 px-6 text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl flex items-center gap-2">
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-black border-t border-slate-200 dark:border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bambi Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}
