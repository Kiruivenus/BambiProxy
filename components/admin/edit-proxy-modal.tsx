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
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"

interface Proxy {
  id: string
  ip: string
  port: number
  username?: string
  password?: string
  country: string
  countryCode: string
  category?: "fb_marketplace" | "residential" | "static_isp"
  protocol?: "http" | "socks5" | "both"
  planDuration?: "daily" | "weekly" | "monthly" | "six_months" | "custom"
  validityDays?: number
  city?: string
  state?: string
  maxUsage: number
  currentUsage: number
  expiresAt: string
  isActive: boolean
  status: "available" | "expired" | "dead"
}

interface EditProxyModalProps {
  proxy: Proxy | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (id: string, updatedFields: any) => Promise<boolean>
}

export const computeEditExpiryForDuration = (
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
  const yyyy = d.getFullYear()
  const MM = pad(d.getMonth() + 1)
  const dd = pad(d.getDate())
  const HH = pad(d.getHours())
  const mm = pad(d.getMinutes())
  return `${yyyy}-${MM}-${dd}T${HH}:${mm}`
}

export function EditProxyModal({ proxy, open, onOpenChange, onSave }: EditProxyModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    ip: "",
    port: "",
    username: "",
    password: "",
    category: "residential" as "fb_marketplace" | "residential" | "static_isp",
    protocol: "both" as "http" | "socks5" | "both",
    planDuration: "daily" as "daily" | "weekly" | "monthly" | "six_months" | "custom",
    validityDays: 1,
    city: "",
    state: "",
    maxUsage: "10",
    expiresAt: "",
  })

  useEffect(() => {
    if (proxy && open) {
      const inferredDuration: "daily" | "weekly" | "monthly" | "six_months" | "custom" =
        proxy.planDuration ||
        (proxy.validityDays === 1
          ? "daily"
          : proxy.validityDays === 7
          ? "weekly"
          : proxy.validityDays === 30
          ? "monthly"
          : proxy.validityDays && proxy.validityDays >= 180
          ? "six_months"
          : "custom")

      setForm({
        ip: proxy.ip || "",
        port: proxy.port ? proxy.port.toString() : "",
        username: proxy.username || "",
        password: proxy.password || "",
        category:
          proxy.category === "static_isp"
            ? "static_isp"
            : proxy.category === "fb_marketplace"
            ? "fb_marketplace"
            : "residential",
        protocol: proxy.protocol || "both",
        planDuration: inferredDuration,
        validityDays:
          proxy.validityDays ||
          (inferredDuration === "daily"
            ? 1
            : inferredDuration === "weekly"
            ? 7
            : inferredDuration === "monthly"
            ? 30
            : inferredDuration === "six_months"
            ? 180
            : 1),
        city: proxy.city || "",
        state: proxy.state || "",
        maxUsage:
          proxy.category === "fb_marketplace"
            ? (proxy.maxUsage ? proxy.maxUsage.toString() : "5")
            : "1",
        expiresAt: proxy.expiresAt ? new Date(proxy.expiresAt).toISOString().slice(0, 16) : "",
      })
    }
  }, [proxy, open])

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
      expiresAt: dur === "custom" ? prev.expiresAt : computeEditExpiryForDuration(dur),
    }))
  }

  const handleSubmit = async () => {
    if (!proxy || !form.ip || !form.port) return
    setSubmitting(true)
    const success = await onSave(proxy.id, {
      ip: form.ip,
      port: Number.parseInt(form.port) || 0,
      username: form.username,
      password: form.password,
      category: form.category,
      protocol: form.protocol,
      planDuration: form.planDuration,
      validityDays: form.validityDays,
      city: form.city || undefined,
      state: form.state || undefined,
      maxUsage: form.category === "fb_marketplace" ? (Number.parseInt(form.maxUsage) || 5) : 1,
      expiresAt: form.expiresAt,
    })
    setSubmitting(false)
    if (success) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold">Edit Proxy</DialogTitle>
          <DialogDescription className="text-xs">Update proxy endpoint, category, protocol, or expiration</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-3">
          {/* 1. Category on full width */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Proxy Category</Label>
            <Select
              value={form.category}
              onValueChange={(v) =>
                setForm((prev) => ({ ...prev, category: v as "fb_marketplace" | "residential" | "static_isp" }))
              }
            >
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

          {/* 2. Protocol & Max Usage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Protocol</Label>
              <Select
                value={form.protocol}
                onValueChange={(v) => setForm((prev) => ({ ...prev, protocol: v as "http" | "socks5" | "both" }))}
              >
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
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Max Usage</Label>
                {form.category !== "fb_marketplace" && (
                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    Dedicated (1 User)
                  </span>
                )}
              </div>
              <Input
                type="number"
                value={form.category === "fb_marketplace" ? form.maxUsage : "1"}
                disabled={form.category !== "fb_marketplace"}
                onChange={(e) => setForm((prev) => ({ ...prev, maxUsage: e.target.value }))}
                placeholder={form.category === "fb_marketplace" ? "5" : "1"}
                className={`h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold ${
                  form.category !== "fb_marketplace" ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>
          </div>

          {/* 3. IP & Port */}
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

          {/* 4. Username & Password */}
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

          {/* 5. City & State */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">City (Optional)</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="New York"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">State / Region (Optional)</Label>
              <Input
                value={form.state}
                onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                placeholder="NY"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* 6. Plan Duration & Expiry */}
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
                Only users purchasing this duration package can consume this proxy.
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
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, expiresAt: e.target.value, planDuration: "custom" }))
                }}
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
            disabled={submitting || !form.ip || !form.port}
            className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
