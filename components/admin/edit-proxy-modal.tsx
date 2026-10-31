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

export function EditProxyModal({ proxy, open, onOpenChange, onSave }: EditProxyModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    ip: "",
    port: "",
    username: "",
    password: "",
    category: "residential" as "fb_marketplace" | "residential" | "static_isp",
    protocol: "both" as "http" | "socks5" | "both",
    city: "",
    state: "",
    maxUsage: "10",
    expiresAt: "",
  })

  useEffect(() => {
    if (proxy && open) {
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
        city: proxy.city || "",
        state: proxy.state || "",
        maxUsage: proxy.maxUsage ? proxy.maxUsage.toString() : "10",
        expiresAt: proxy.expiresAt ? new Date(proxy.expiresAt).toISOString().slice(0, 16) : "",
      })
    }
  }, [proxy, open])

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
      city: form.city || undefined,
      state: form.state || undefined,
      maxUsage: Number.parseInt(form.maxUsage) || 1,
      expiresAt: form.expiresAt,
    })
    setSubmitting(false)
    if (success) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Proxy</DialogTitle>
          <DialogDescription>Update proxy endpoint, category, protocol, or expiration</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  setForm((prev) => ({ ...prev, category: v as "fb_marketplace" | "residential" | "static_isp" }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fb_marketplace">Section 1: FB Marketplace</SelectItem>
                  <SelectItem value="residential">Section 2: Premium Residential</SelectItem>
                  <SelectItem value="static_isp">Section 3: Static ISP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Protocol</Label>
              <Select
                value={form.protocol}
                onValueChange={(v) => setForm((prev) => ({ ...prev, protocol: v as "http" | "socks5" | "both" }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">HTTP & SOCKS5</SelectItem>
                  <SelectItem value="http">HTTP</SelectItem>
                  <SelectItem value="socks5">SOCKS5</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>IP Address</Label>
              <Input
                value={form.ip}
                onChange={(e) => setForm((prev) => ({ ...prev, ip: e.target.value }))}
                placeholder="192.168.1.1"
              />
            </div>
            <div className="space-y-2">
              <Label>Port</Label>
              <Input
                value={form.port}
                onChange={(e) => setForm((prev) => ({ ...prev, port: e.target.value }))}
                placeholder="8080"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Username (optional)</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Password (optional)</Label>
              <Input
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>City (optional)</Label>
              <Input
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="New York"
              />
            </div>
            <div className="space-y-2">
              <Label>State / Region (optional)</Label>
              <Input
                value={form.state}
                onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                placeholder="NY"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Max Usage</Label>
              <Input
                type="number"
                value={form.maxUsage}
                onChange={(e) => setForm((prev) => ({ ...prev, maxUsage: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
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
          <Button
            onClick={handleSubmit}
            disabled={submitting || !form.ip || !form.port}
            className="bg-[#245BDB] hover:bg-[#1677FF] text-white"
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
