import { PublicNavBar } from "@/components/public-navbar"
import { BrandLogo } from "@/components/brand-logo"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Mail, MessageCircle, Send, Clock, ShieldCheck, ArrowRight } from "lucide-react"
import Link from "next/link"

export const metadata = {
  title: "Contact Support | BAMBI PROXY",
  description: "Get in touch with the BAMBI PROXY technical and customer support teams.",
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col selection:bg-[#245BDB] selection:text-white">
      <PublicNavBar mode="landing" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 md:px-12 lg:px-20">
        <div className="max-w-4xl mx-auto space-y-12">
          {/* Header */}
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1677FF] px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
              Customer Support
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-sans">
              Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1677FF] via-[#3B82F6] to-[#60A5FA]">BAMBI PROXY</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300">
              Our engineering and customer support engineers are available 24/7 to assist with proxy setup, payments, and custom volume orders.
            </p>
          </div>

          {/* Contact Channels Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-[#0B0D12] border-[#181D29] text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-[#245BDB] mb-3">
                  <Send className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Telegram Support</CardTitle>
                <p className="text-xs text-slate-400 mt-1">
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

            <Card className="bg-[#0B0D12] border-[#181D29] text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">WhatsApp Direct</CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  Direct message our support desk for M-Pesa payment confirmations and urgent inquiries.
                </p>
              </CardHeader>
              <CardContent>
                <Link href="/support">
                  <Button variant="outline" className="w-full text-xs font-semibold rounded-lg border-[#181D29] bg-[#11151D] text-white hover:bg-[#181D29]">
                    Connect WhatsApp
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-[#0B0D12] border-[#181D29] text-white flex flex-col justify-between">
              <CardHeader>
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-3">
                  <Mail className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Official Email</CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  For corporate billing, large custom allocations, partnerships, and legal inquiries.
                </p>
              </CardHeader>
              <CardContent>
                <a href="mailto:support@bambiproxy.com">
                  <Button variant="outline" className="w-full text-xs font-semibold rounded-lg border-[#181D29] bg-[#11151D] text-white hover:bg-[#181D29]">
                    support@bambiproxy.com
                  </Button>
                </a>
              </CardContent>
            </Card>
          </div>

          {/* Support Ticket Notice */}
          <div className="p-8 rounded-2xl bg-[#0B0D12] border border-[#181D29] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
                <Clock className="h-4 w-4" />
                <span>Existing Customer?</span>
              </div>
              <h3 className="text-xl font-bold font-sans">Open an In-Dashboard Support Ticket</h3>
              <p className="text-xs text-slate-400 max-w-xl">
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

      {/* Footer */}
      <footer className="bg-[#0B0D12] border-t border-[#181D29] py-12 px-4 sm:px-6 md:px-12 lg:px-20 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} BAMBI PROXY. All rights reserved.</p>
      </footer>
    </div>
  )
}

