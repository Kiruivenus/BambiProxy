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
  planDuration: "daily" | "weekly" | "monthly" | "six_months" | "custom"
  validityDays: number
  defaultMaxUsage: number
  defaultExpiresAt: string
  rawLines: string
}

interface BulkUploadModalProps {
  pricing: PricingItem[]
  onUpload: (config: BulkUploadConfig) => Promise<boolean>
  noPricingConfigured: boolean
}

export const computeBulkExpiryForDuration = (
  duration: "daily" | "weekly" | "monthly" | "six_months" | "custom"
): string => {
  const d = new Date()
  if (duration === "daily") {
    d.setDate(d.getDate() + 1)
  } else if (duration === "weekly") {
    d.setDate(d.getDate() + 7)
  } else if (duration === "monthly") {
    d.setDate(d.getDate() + 30)
  } else if (duration === "six_months") {
    d.setDate(d.getDate() + 180)
  }
  const pad = (n: number) => n.toString().padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function BulkUploadModal({ pricing, onUpload, noPricingConfigured }: BulkUploadModalProps) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [category, setCategory] = useState<"fb_marketplace" | "residential" | "static_isp">("residential")
  const [protocol, setProtocol] = useState<"http" | "socks5" | "both">("both")
  const [bulkCountry, setBulkCountry] = useState("")
  const [planDuration, setPlanDuration] = useState<"daily" | "weekly" | "monthly" | "six_months" | "custom">("daily")
  const [validityDays, setValidityDays] = useState<number>(1)
  const [defaultMaxUsage, setDefaultMaxUsage] = useState("1")
  const [defaultExpiresAt, setDefaultExpiresAt] = useState("")
  const [bulkData, setBulkData] = useState("")

  useEffect(() => {
    if (open) {
      const initialDur = category === "static_isp" ? "six_months" : "daily"
      const initialDays = initialDur === "six_months" ? 180 : 1
      setPlanDuration(initialDur)
      setValidityDays(initialDays)
      setDefaultExpiresAt(computeBulkExpiryForDuration(initialDur))
      setDefaultMaxUsage(category === "fb_marketplace" ? "5" : "1")
    }
  }, [open, category])

  const handleCategoryChange = (cat: "fb_marketplace" | "residential" | "static_isp") => {
    setCategory(cat)
    const initialDur = cat === "static_isp" ? "six_months" : "daily"
    const initialDays = initialDur === "six_months" ? 180 : 1
    setPlanDuration(initialDur)
    setValidityDays(initialDays)
    setDefaultExpiresAt(computeBulkExpiryForDuration(initialDur))
    setDefaultMaxUsage(cat === "fb_marketplace" ? "5" : "1")

    const nextPricing = pricing.filter((p) => {
      if (cat === "static_isp") return p.category === "static_isp"
      if (cat === "fb_marketplace") return p.category === "fb_marketplace"
      return p.category === "residential"
    })
    if (!nextPricing.some((p) => p.country.toLowerCase() === bulkCountry.toLowerCase())) {
      setBulkCountry("")
    }
  }

  const handleDurationChange = (dur: "daily" | "weekly" | "monthly" | "six_months" | "custom") => {
    let days = 1
    if (dur === "daily") days = 1
    else if (dur === "weekly") days = 7
    else if (dur === "monthly") days = 30
    else if (dur === "six_months") days = 180
    setPlanDuration(dur)
    setValidityDays(days)
    if (dur !== "custom") {
      setDefaultExpiresAt(computeBulkExpiryForDuration(dur))
    }
  }

  const filteredPricing = pricing.filter((p) => {
    if (category === "static_isp") return p.category === "static_isp"
    if (category === "fb_marketplace") return p.category === "fb_marketplace"
    return p.category === "residential"
  })
  const displayPricing = filteredPricing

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
      planDuration,
      validityDays,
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
            <Select value={category} onValueChange={(v) => handleCategoryChange(v as any)}>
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
              <Label className="text-xs font-semibold">Country (from Available Countries)</Label>
              <Select
                value={bulkCountry}
                onValueChange={setBulkCountry}
                disabled={displayPricing.length === 0}
              >
                <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                  <SelectValue
                    placeholder={
                      displayPricing.length === 0
                        ? "No available countries configured for this category"
                        : "Select country"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  {displayPricing.length === 0 ? (
                    <div className="p-3 text-xs text-muted-foreground text-center">
                      No countries configured for this category. Add in Pricing &gt; Available Countries.
                    </div>
                  ) : (
                    displayPricing.map((p) => (
                      <SelectItem key={p.id || p.country} value={p.country}>
                        {p.country} ({p.countryCode})
                      </SelectItem>
                    ))
                  )}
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

          {/* 3. Plan Duration & Expiry */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Plan Duration / Access Tier</Label>
                <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded">
                  Strict Isolation
                </span>
              </div>
              <Select value={planDuration} onValueChange={(v) => handleDurationChange(v as any)}>
                <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                  <SelectItem value="daily">Daily (24 Hours — Tomorrow Same Time)</SelectItem>
                  <SelectItem value="weekly">Weekly (7 Days Access)</SelectItem>
                  <SelectItem value="monthly">Monthly (30 Days Access)</SelectItem>
                  <SelectItem value="six_months">6 Months (180 Days Access)</SelectItem>
                  <SelectItem value="custom">Custom Expiry Date</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Only users purchasing this duration package can consume these proxies.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Default Expiry Date</Label>
                <span className="text-[10px] text-muted-foreground">Auto-calculated</span>
              </div>
              <Input
                type="datetime-local"
                value={defaultExpiresAt}
                onChange={(e) => {
                  setDefaultExpiresAt(e.target.value)
                  setPlanDuration("custom")
                }}
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono"
              />
              <p className="text-[10px] text-muted-foreground">
                Defaults to same-time end of duration. You can adjust manually.
              </p>
            </div>
          </div>

          {/* 4. Default Max Usage */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Default Max Usage (Buyers per Proxy)</Label>
              {category !== "fb_marketplace" && (
                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  Dedicated (1 User Only)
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
            <p className="text-[10px] text-muted-foreground">
              {category === "fb_marketplace"
                ? "FB Marketplace: shared pool up to this number of buyers."
                : "Private: sold to 1 user only, turns off immediately after purchase."}
            </p>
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
