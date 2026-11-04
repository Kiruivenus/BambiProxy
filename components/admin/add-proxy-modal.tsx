"use client"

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
import { Loader2, Plus } from "lucide-react"
import { parseProxyString } from "@/lib/proxy-parser"

interface PricingItem {
  id: string
  country: string
  countryCode: string
  category?: string
}

interface AddProxyModalProps {
  pricing: PricingItem[]
  onAdd: (proxyData: any) => Promise<boolean>
  noPricingConfigured: boolean
}

export const computeExpiryForDuration = (
  duration: "daily" | "weekly" | "monthly" | "six_months" | "custom"
): string => {
  const d = new Date()
  if (duration === "daily") {
    d.setDate(d.getDate() + 1) // Tomorrow at exact same time
  } else if (duration === "weekly") {
    d.setDate(d.getDate() + 7) // 7 days from now at exact same time
  } else if (duration === "monthly") {
    d.setDate(d.getDate() + 30) // 30 days from now at exact same time
  } else if (duration === "six_months") {
    d.setDate(d.getDate() + 180) // 180 days from now at exact same time
  }
  const pad = (n: number) => n.toString().padStart(2, "0")
  const yyyy = d.getFullYear()
  const MM = pad(d.getMonth() + 1)
  const dd = pad(d.getDate())
  const HH = pad(d.getHours())
  const mm = pad(d.getMinutes())
  return `${yyyy}-${MM}-${dd}T${HH}:${mm}`
}

export function AddProxyModal({ pricing, onAdd, noPricingConfigured }: AddProxyModalProps) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [pasteValue, setPasteValue] = useState("")
  const [parseError, setParseError] = useState<string | null>(null)

  const [form, setForm] = useState({
    category: "residential",
    planDuration: "daily" as "daily" | "weekly" | "monthly" | "six_months" | "custom",
    validityDays: 1,
    ip: "",
    port: "",
    username: "",
    password: "",
    country: "",
    countryCode: "",
    city: "",
    protocol: "both",
    maxUsage: "1",
    expiresAt: computeExpiryForDuration("daily"),
  })

  useEffect(() => {
    if (open) {
      setForm({
        category: "residential",
        planDuration: "daily",
        validityDays: 1,
        ip: "",
        port: "",
        username: "",
        password: "",
        country: "",
        countryCode: "",
        city: "",
        protocol: "both",
        maxUsage: "1",
        expiresAt: computeExpiryForDuration("daily"),
      })
      setPasteValue("")
      setParseError(null)
    }
  }, [open])

  const filteredPricing = pricing.filter((p) => {
    if (form.category === "static_isp") return p.category === "static_isp"
    if (form.category === "fb_marketplace") return p.category === "fb_marketplace"
    return p.category === "residential"
  })
  const displayPricing = filteredPricing

  const handleCategoryChange = (cat: string) => {
    const defaultDuration: "daily" | "weekly" | "monthly" | "six_months" | "custom" =
      cat === "static_isp" ? "six_months" : "daily"
    const defaultDays = defaultDuration === "six_months" ? 180 : 1

    const nextCategoryPricing = pricing.filter((p) => {
      if (cat === "static_isp") return p.category === "static_isp"
      if (cat === "fb_marketplace") return p.category === "fb_marketplace"
      return p.category === "residential"
    })
    const isStillValid = nextCategoryPricing.some(
      (p) => p.country.toLowerCase() === form.country.toLowerCase()
    )

    setForm((prev) => ({
      ...prev,
      category: cat,
      country: isStillValid ? prev.country : "",
      countryCode: isStillValid ? prev.countryCode : "",
      planDuration: defaultDuration,
      validityDays: defaultDays,
      maxUsage: cat === "fb_marketplace" ? "5" : "1",
      expiresAt: computeExpiryForDuration(defaultDuration),
    }))
  }

  const handleDurationChange = (dur: "daily" | "weekly" | "monthly" | "six_months" | "custom") => {
    let days = 1
    if (dur === "daily") days = 1
    else if (dur === "weekly") days = 7
    else if (dur === "monthly") days = 30
    else if (dur === "six_months") days = 180

    setForm((prev) => ({
      ...prev,
      planDuration: dur,
      validityDays: days,
      expiresAt: dur === "custom" ? prev.expiresAt : computeExpiryForDuration(dur),
    }))
  }

  const handleExpiryChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      expiresAt: val,
      planDuration: "custom",
    }))
  }

  const handleCountrySelect = (countryName: string) => {
    const selectedPricing = displayPricing.find((p) => p.country === countryName)
    if (selectedPricing) {
      setForm((prev) => ({
        ...prev,
        country: selectedPricing.country,
        countryCode: selectedPricing.countryCode,
      }))
    }
  }

  const handlePasteChange = (value: string) => {
    setPasteValue(value)
    if (!value.trim()) {
      setParseError(null)
      return
    }

    const parsed = parseProxyString(value)
    if (parsed) {
      setForm((prev) => ({
        ...prev,
        ip: parsed.ip,
        port: parsed.port,
        username: parsed.username || "",
        password: parsed.password || "",
      }))
      setParseError(null)
    } else {
      setParseError("Could not auto-detect format. Expected ip:port:user:pass or user:pass@ip:port")
    }
  }

  const handleSubmit = async () => {
    if (!form.ip || !form.port || !form.country) return
    setSubmitting(true)
    const success = await onAdd({
      ...form,
      port: Number.parseInt(form.port, 10) || 0,
      maxUsage: Number.parseInt(form.maxUsage, 10) || 1,
    })
    setSubmitting(false)
    if (success) {
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={noPricingConfigured} className="bg-[#245BDB] hover:bg-[#1677FF] text-white">
          <Plus className="mr-2 h-4 w-4" />
          Add Single Proxy
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold">Add Proxy Endpoint</DialogTitle>
          <DialogDescription className="text-xs">Assign to Residential or Static ISP inventory</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {/* 1. Category on full width for complete readability */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Proxy Category</Label>
            <Select value={form.category} onValueChange={handleCategoryChange}>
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
                value={form.country}
                onValueChange={handleCountrySelect}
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
              <Select value={form.protocol} onValueChange={(v) => setForm((prev) => ({ ...prev, protocol: v }))}>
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

          {/* 3. Quick Paste String */}
          <div className="space-y-1.5">
            <Label htmlFor="paste-proxy" className="text-xs font-semibold">Quick Paste String</Label>
            <Input
              id="paste-proxy"
              value={pasteValue}
              onChange={(e) => handlePasteChange(e.target.value)}
              placeholder="ip:port:username:password or user:pass@ip:port"
              className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono"
            />
            {parseError && <p className="text-[11px] text-destructive font-medium">{parseError}</p>}
          </div>

          {/* 4. IP Address & Port */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">IP Address</Label>
              <Input
                value={form.ip}
                onChange={(e) => setForm((prev) => ({ ...prev, ip: e.target.value }))}
                placeholder="192.168.1.1"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Port</Label>
              <Input
                value={form.port}
                onChange={(e) => setForm((prev) => ({ ...prev, port: e.target.value }))}
                placeholder="8080"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono"
              />
            </div>
          </div>

          {/* 5. Username & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Username (Optional)</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="Proxy username"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Password (Optional)</Label>
              <Input
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Proxy password"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* 6. City / State & Max Concurrent Buyers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">City / State (Optional)</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="e.g. New York, NY"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Max Concurrent Buyers</Label>
                {form.category !== "fb_marketplace" && (
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    Dedicated (1 User Only)
                  </span>
                )}
              </div>
              <Input
                type="number"
                value={form.category === "fb_marketplace" ? form.maxUsage : "1"}
                disabled={form.category !== "fb_marketplace"}
                onChange={(e) => setForm((prev) => ({ ...prev, maxUsage: e.target.value }))}
                placeholder={form.category === "fb_marketplace" ? "e.g. 5" : "1"}
                className={`h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold ${
                  form.category !== "fb_marketplace" ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
              <p className="text-[10px] text-muted-foreground">
                {form.category === "fb_marketplace"
                  ? "FB Marketplace: shared pool up to this number of buyers."
                  : "Private: sold to 1 user only, turns off immediately after purchase."}
              </p>
            </div>
          </div>

          {/* 7. Plan Duration & Expiry Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Plan Duration / Access Tier</Label>
                <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded">
                  Strict Isolation
                </span>
              </div>
              <Select value={form.planDuration} onValueChange={(v) => handleDurationChange(v as any)}>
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
                Only users purchasing this selected duration package can consume this proxy.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Expires At</Label>
                <span className="text-[10px] text-muted-foreground">Auto-calculated</span>
              </div>
              <Input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => handleExpiryChange(e.target.value)}
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono"
              />
              <p className="text-[10px] text-muted-foreground">
                Defaults to same-time end of duration. You can adjust manually.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            onClick={handleSubmit}
            disabled={submitting || !form.country || !form.ip || !form.port}
            className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Proxy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
