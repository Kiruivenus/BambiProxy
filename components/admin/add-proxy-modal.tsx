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

const getFutureExpiry = (hours = 24) => {
  const d = new Date()
  d.setHours(d.getHours() + hours)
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
    ip: "",
    port: "",
    username: "",
    password: "",
    country: "",
    countryCode: "",
    city: "",
    protocol: "both",
    maxUsage: "5",
    expiresAt: "",
  })

  useEffect(() => {
    if (open) {
      setForm({
        category: "residential",
        ip: "",
        port: "",
        username: "",
        password: "",
        country: "",
        countryCode: "",
        city: "",
        protocol: "both",
        maxUsage: "5",
        expiresAt: getFutureExpiry(24),
      })
      setPasteValue("")
      setParseError(null)
    }
  }, [open])

  const filteredPricing = pricing.filter((p) => {
    if (form.category === "static_isp") return p.category === "static_isp"
    if (form.category === "fb_marketplace") return p.category === "fb_marketplace"
    return !p.category || p.category === "residential"
  })
  const displayPricing = filteredPricing.length > 0 ? filteredPricing : pricing

  const handleCategoryChange = (cat: string) => {
    setForm((prev) => ({
      ...prev,
      category: cat,
      maxUsage: cat === "static_isp" ? "1" : "5",
      expiresAt: cat === "static_isp" ? getFutureExpiry(24 * 30) : getFutureExpiry(24),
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
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Proxy Endpoint</DialogTitle>
          <DialogDescription>Assign to Residential or Static ISP inventory</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3.5 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={handleCategoryChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fb_marketplace">Section 1: FB Marketplace Residential</SelectItem>
                  <SelectItem value="residential">Section 2: Premium Residential</SelectItem>
                  <SelectItem value="static_isp">Section 3: Static Residential / ISP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Protocol</Label>
              <Select value={form.protocol} onValueChange={(v) => setForm((prev) => ({ ...prev, protocol: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">HTTP & SOCKS5</SelectItem>
                  <SelectItem value="http">HTTP Only</SelectItem>
                  <SelectItem value="socks5">SOCKS5 Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="paste-proxy">Quick Paste String</Label>
            <Input
              id="paste-proxy"
              value={pasteValue}
              onChange={(e) => handlePasteChange(e.target.value)}
              placeholder="ip:port:username:password or user:pass@ip:port"
            />
            {parseError && <p className="text-[11px] text-destructive font-medium">{parseError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>IP Address</Label>
              <Input
                value={form.ip}
                onChange={(e) => setForm((prev) => ({ ...prev, ip: e.target.value }))}
                placeholder="192.168.1.1"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Port</Label>
              <Input
                value={form.port}
                onChange={(e) => setForm((prev) => ({ ...prev, port: e.target.value }))}
                placeholder="8080"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Country</Label>
              <Select value={form.country} onValueChange={handleCountrySelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {displayPricing.map((p) => (
                    <SelectItem key={p.id} value={p.country}>
                      {p.country} ({p.countryCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>City / State (Optional)</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="e.g. New York"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Max Concurrent Buyers</Label>
              <Input
                type="number"
                value={form.maxUsage}
                onChange={(e) => setForm((prev) => ({ ...prev, maxUsage: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expires At</Label>
              <Input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={submitting || !form.country || !form.ip || !form.port}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Proxy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
