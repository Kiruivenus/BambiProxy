"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  MessageCircle, 
  Users, 
  ExternalLink, 
  BookOpen, 
  Loader2, 
  LifeBuoy, 
  Ticket, 
  Send,
  Code2
} from "lucide-react"
import Link from "next/link"
import { CustomerTickets } from "@/components/customer-tickets"
import { PageLoader } from "@/components/ui/infusion-spinner"

interface SupportConfig {
  whatsappNumber: string
  whatsappGroup: string
  telegramAgent: string
  telegramGroup: string
}

interface SupportContentProps {
  user?: { email: string; name: string; role: string } | null
  isEmbedded?: boolean
}

export function SupportContent({ user, isEmbedded = false }: SupportContentProps) {
  const [supportConfig, setSupportConfig] = useState<SupportConfig>({
    whatsappNumber: "",
    whatsappGroup: "",
    telegramAgent: "",
    telegramGroup: "",
  })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"channels" | "tickets" | "guides">("channels")

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch("/api/support/config")
        if (response.ok) {
          const data = await response.json()
          setSupportConfig(data.config || {
            whatsappNumber: "",
            whatsappGroup: "",
            telegramAgent: "",
            telegramGroup: "",
          })
        }
      } catch (error) {
        console.error("Failed to fetch support config:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchConfig()
  }, [])

  const whatsappAgentUrl = supportConfig.whatsappNumber
    ? `https://wa.me/${supportConfig.whatsappNumber.replace(/\D/g, "")}`
    : ""
  const telegramAgentUrl = supportConfig.telegramAgent ? `https://t.me/${supportConfig.telegramAgent}` : ""

  return (
    <div className="space-y-3 sm:space-y-4 w-full">
      {/* Dashboard-Style Header Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-4.5 transition-all">
        <div className="flex items-start gap-3 sm:gap-3.5">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-[#2E90FA] via-[#1D74F2] to-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25 select-none">
            <LifeBuoy className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
          </div>

          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-[#2E90FA]/12 text-[#2E90FA] border border-[#2E90FA]/25 shrink-0">
                Bambi Proxy
              </span>
              <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-snug uppercase">
                Official Support Center &amp; Tickets
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed max-w-2xl">
              Connect directly with our 24/7 technical team via WhatsApp &amp; Telegram, or submit and manage support tickets for proxy claims and refunds.
            </p>
          </div>
        </div>
      </div>

      {/* Modern Horizontal Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("channels")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "channels"
              ? "bg-white dark:bg-[#1E2129] text-[#245BDB] dark:text-[#3B82F6] shadow-xs"
              : "text-slate-600 dark:text-[#8E95A2] hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Direct Channels</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tickets")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "tickets"
              ? "bg-white dark:bg-[#1E2129] text-[#245BDB] dark:text-[#3B82F6] shadow-xs"
              : "text-slate-600 dark:text-[#8E95A2] hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Ticket className="h-3.5 w-3.5" />
          <span>Support Tickets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("guides")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "guides"
              ? "bg-white dark:bg-[#1E2129] text-[#245BDB] dark:text-[#3B82F6] shadow-xs"
              : "text-slate-600 dark:text-[#8E95A2] hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>Integration Guides</span>
        </button>
      </div>

      {/* TAB 1: DIRECT CHANNELS */}
      {activeTab === "channels" && (
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519]">
              <PageLoader message="Loading support channels..." size="md" variant="brand" className="min-h-0 py-0" />
            </div>
          ) : (
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              {/* WhatsApp Agent */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      WhatsApp Live Agent
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
                      Chat directly with our verified support team on WhatsApp.
                    </p>
                  </div>
                </div>
                {whatsappAgentUrl ? (
                  <Button asChild className="h-8 sm:h-9 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold rounded-xl cursor-pointer">
                    <a href={whatsappAgentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2">
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Chat on WhatsApp</span>
                      <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400">WhatsApp agent currently unavailable</p>
                )}
              </div>

              {/* Telegram Agent */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-[#2E90FA] flex items-center justify-center shrink-0">
                    <Send className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      Telegram Support Agent
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
                      Fast 1-on-1 assistance for order queries and API questions.
                    </p>
                  </div>
                </div>
                {telegramAgentUrl ? (
                  <Button asChild className="h-8 sm:h-9 bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold rounded-xl cursor-pointer">
                    <a href={telegramAgentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2">
                      <Send className="h-3.5 w-3.5" />
                      <span>Chat on Telegram</span>
                      <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400">Telegram agent currently unavailable</p>
                )}
              </div>

              {/* WhatsApp Community Group */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      WhatsApp Community Group
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
                      Join our customer group for real-time stock alerts and proxy tips.
                    </p>
                  </div>
                </div>
                {supportConfig.whatsappGroup ? (
                  <Button asChild variant="outline" className="h-8 sm:h-9 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-[#1F222B] cursor-pointer">
                    <a href={supportConfig.whatsappGroup} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2">
                      <Users className="h-3.5 w-3.5" />
                      <span>Join WhatsApp Group</span>
                      <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400">Community group link not active</p>
                )}
              </div>

              {/* Telegram Community Channel */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-[#2E90FA] flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      Telegram Official Channel
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
                      Stay updated with platform announcements, discount codes, and uptime news.
                    </p>
                  </div>
                </div>
                {supportConfig.telegramGroup ? (
                  <Button asChild variant="outline" className="h-8 sm:h-9 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] text-slate-900 dark:text-white text-xs font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-[#1F222B] cursor-pointer">
                    <a href={supportConfig.telegramGroup} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2">
                      <Users className="h-3.5 w-3.5" />
                      <span>Join Telegram Channel</span>
                      <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400">Telegram channel not active</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SUPPORT TICKETS */}
      {activeTab === "tickets" && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5">
          <CustomerTickets />
        </div>
      )}

      {/* TAB 3: INTEGRATION GUIDES */}
      {activeTab === "guides" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-[#2E90FA]" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">SMTP Setup Guide</h3>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2]">
                Configure email sending with dedicated SMTP credentials and port options.
              </p>
              <Button asChild variant="outline" className="h-8 text-xs font-bold rounded-xl bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] cursor-pointer">
                <Link href="/guides/smtp-setup" className="flex items-center gap-1.5">
                  <span>View Guide</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </Button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-emerald-500" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Documentation Center</h3>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2]">
                Comprehensive guides for SOCKS5, proxy formatting, refund policies, and APIs.
              </p>
              <Button asChild variant="outline" className="h-8 text-xs font-bold rounded-xl bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] cursor-pointer">
                <Link href="/docs" className="flex items-center gap-1.5">
                  <span>Read Docs</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
