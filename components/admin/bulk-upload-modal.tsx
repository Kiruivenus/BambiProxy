"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Upload, FileText } from "lucide-react"

interface PricingItem {
  id: string
  country: string
  countryCode: string
  category?: string
}

export interface BulkUploadConfig {
  country: string
  category: "fb_marketplace" | "residential" | "static_isp"
  protocol: "http" | "socks5" | "both"
  defaultMaxUsage: number
  defaultExpiresAt: string
  rawLines: string
}

interface BulkUploadModalProps {
  pricing: PricingItem[]
  onUpload: (config: BulkUploadConfig) => Promise<boolean>
  noPricingConfigured: boolean
}

const getFutureExpiry = (hours = 24) => {
  const d = new Date()
  d.setHours(d.getHours() + hours)
  const pad = (n: number) => n.toString().padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function BulkUploadModal({ pricing, onUpload, noPricingConfigured }: BulkUploadModalProps) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [category, setCategory] = useState<"fb_marketplace" | "residential" | "static_isp">("residential")
  const [protocol, setProtocol] = useState<"http" | "socks5" | "both">("both")
  const [bulkCountry, setBulkCountry] = useState("")
  const [defaultMaxUsage, setDefaultMaxUsage] = useState("1")
  const [defaultExpiresAt, setDefaultExpiresAt] = useState("")
  const [bulkData, setBulkData] = useState("")

  useEffect(() => {
    if (open) {
      setDefaultExpiresAt(getFutureExpiry(category === "static_isp" ? 24 * 30 : 24))
      setDefaultMaxUsage(category === "fb_marketplace" ? "5" : "1")
    }
  }, [open, category])

  const filteredPricing = pricing.filter((p) => {
    if (category === "static_isp") return p.category === "static_isp"
    if (category === "fb_marketplace") return p.category === "fb_marketplace"
    return !p.category || p.category === "residential"
  })
  const displayPricing = filteredPricing.length > 0 ? filteredPricing : pricing

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = String(ev.target?.result || "")
      setBulkData((prev) => (prev ? `${prev}\n${text}` : text))
    }
    reader.readAsText(file)
  }

  const handleSubmit = async () => {
    if (!bulkCountry || !bulkData.trim()) return
    setSubmitting(true)
    const success = await onUpload({
      country: bulkCountry,
      category,
      protocol,
      defaultMaxUsage: category === "fb_marketplace" ? (Number(defaultMaxUsage) || 5) : 1,
      defaultExpiresAt,
      rawLines: bulkData,
    })
    setSubmitting(false)
    if (success) {
      setOpen(false)
      setBulkData("")
    }
  }

  const lineCount = bulkData.split(/\r?\n/).filter((l) => l.trim()).length

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={noPricingConfigured}>
          <Upload className="mr-2 h-4 w-4" />
          Bulk Import (.TXT / .CSV)
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold">Bulk Proxy Inventory Upload</DialogTitle>
          <DialogDescription className="text-xs">
            Paste lines or upload a .TXT / .CSV file (`ip:port:user:pass` or `ip,port,user,pass`). Duplicate active IP:Port endpoints are skipped automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {/* 1. Category on full width */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Proxy Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as "fb_marketplace" | "residential" | "static_isp")}>
              <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                <SelectItem value="fb_marketplace">Section 1: FB Marketplace Residential</SelectItem>
                <SelectItem value="residential">Section 2: Premium Residential</SelectItem>
                <SelectItem value="static_isp">Section 3: Static Residential / ISP</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 2. Country & Protocol */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Country (from Pricing)</Label>
              <Select value={bulkCountry} onValueChange={setBulkCountry}>
                <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  {displayPricing.map((p) => (
                    <SelectItem key={p.id} value={p.country}>
                      {p.country} ({p.countryCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Supported Protocol</Label>
              <Select value={protocol} onValueChange={(v) => setProtocol(v as "http" | "socks5" | "both")}>
                <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <SelectItem value="both">HTTP & SOCKS5</SelectItem>
                  <SelectItem value="http">HTTP Only</SelectItem>
                  <SelectItem value="socks5">SOCKS5 Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 3. Default Max Usage & Expiry */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Default Max Usage</Label>
                {category !== "fb_marketplace" && (
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    Dedicated (1 User)
                  </span>
                )}
              </div>
              <Input
                type="number"
                value={category === "fb_marketplace" ? defaultMaxUsage : "1"}
                disabled={category !== "fb_marketplace"}
                onChange={(e) => setDefaultMaxUsage(e.target.value)}
                min={1}
                placeholder={category === "fb_marketplace" ? "5" : "1"}
                className={`h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold ${
                  category !== "fb_marketplace" ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Default Expiry Date</Label>
              <Input
                type="datetime-local"
                value={defaultExpiresAt}
                onChange={(e) => setDefaultExpiresAt(e.target.value)}
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* 4. Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Proxy List ({lineCount} lines detected)</Label>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B82F6] hover:underline cursor-pointer">
                <FileText className="h-3.5 w-3.5" />
                <span>Load .TXT / .CSV File</span>
                <input type="file" accept=".txt,.csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <Textarea
              value={bulkData}
              onChange={(e) => setBulkData(e.target.value)}
              placeholder={"192.168.1.1:8080:username:password\n192.168.1.2:8080:username:password"}
              rows={8}
              className="font-mono text-xs rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29]"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            onClick={handleSubmit}
            disabled={submitting || !bulkCountry || !bulkData.trim()}
            className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Upload {lineCount > 0 ? `${lineCount} Proxies` : "Inventory"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
