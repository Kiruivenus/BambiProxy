"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Plus, Trash2, Mail, Edit2 } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/ui/use-toast"

interface PricingItem {
  id: string
  country: string
  countryCode: string
  category?: "fb_marketplace" | "residential" | "static_isp"
  daily: number
  durationDays?: number
  description?: string
  isPopular?: boolean
  isEnabled: boolean
}

interface EmailDomain {
  _id: string
  domain: string
}

interface EmailPricingItem {
  id: string
  domainId: string
  domain: string
  pricePerEmail: number
  isEnabled: boolean
}

export function PricingManagement() {
  const { toast } = useToast()
  const [pricing, setPricing] = useState<PricingItem[]>([])
  const [emailDomains, setEmailDomains] = useState<EmailDomain[]>([])
  const [emailPricing, setEmailPricing] = useState<EmailPricingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [editProxyPricingOpen, setEditProxyPricingOpen] = useState(false)
  const [addEmailPricingOpen, setAddEmailPricingOpen] = useState(false)
  const [editEmailPricingOpen, setEditEmailPricingOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("proxy")
  const [editingProxyPricing, setEditingProxyPricing] = useState<PricingItem | null>(null)
  const [editingEmailPricing, setEditingEmailPricing] = useState<EmailPricingItem | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({ open: false, title: "", description: "", onConfirm: () => {} })

  const [newPricing, setNewPricing] = useState({
    country: "",
    countryCode: "",
    category: "residential" as "fb_marketplace" | "residential" | "static_isp",
    daily: "",
    durationDays: "1",
    description: "",
    isPopular: false,
  })

  const [newEmailPricing, setNewEmailPricing] = useState({
    domainId: "",
    pricePerEmail: "",
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [pricingRes, domainsRes, emailPricingRes] = await Promise.all([
        fetch("/api/admin/pricing"),
        fetch("/api/admin/emails/domains"),
        fetch("/api/admin/emails/pricing"),
      ])

      const [pricingData, domainsData, emailPricingData] = await Promise.all([
        pricingRes.json(),
        domainsRes.json(),
        emailPricingRes.json(),
      ])

      if (!pricingRes.ok) throw new Error(pricingData.error || "Failed to fetch pricing")
      if (!domainsRes.ok) throw new Error(domainsData.error || "Failed to fetch domains")
      if (!emailPricingRes.ok) throw new Error(emailPricingData.error || "Failed to fetch email pricing")

      setPricing(pricingData.pricing || [])
      setEmailDomains(domainsData.domains || [])
      setEmailPricing(emailPricingData.pricing || [])
    } catch (err: any) {
      console.error("Failed to fetch data:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetPricingForm = () => {
    setNewPricing({
      country: "",
      countryCode: "",
      category: "residential",
      daily: "",
      durationDays: "1",
      description: "",
      isPopular: false,
    })
  }

  const handleAddPricing = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: newPricing.country.trim(),
          countryCode: newPricing.countryCode.trim().toUpperCase(),
          category: newPricing.category,
          daily: Number.parseInt(newPricing.daily, 10),
          durationDays: Number.parseInt(newPricing.durationDays, 10) || (newPricing.category === "static_isp" ? 30 : 1),
          description: newPricing.description.trim() || undefined,
          isPopular: newPricing.isPopular,
        }),
      })

      if (res.ok) {
        setAddOpen(false)
        resetPricingForm()
        fetchData()
        toast({ title: "Pricing Saved", description: "Proxy product pricing saved successfully." })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to add pricing:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleEnabled = async (id: string, isEnabled: boolean) => {
    try {
      const res = await fetch(`/api/admin/pricing/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled }),
      })
      if (res.ok) {
        fetchData()
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update pricing:", err)
    }
  }

  const handleEditProxyPricing = (item: PricingItem) => {
    setEditingProxyPricing(item)
    const cat =
      item.category === "static_isp"
        ? "static_isp"
        : item.category === "fb_marketplace"
        ? "fb_marketplace"
        : "residential"
    setNewPricing({
      country: item.country,
      countryCode: item.countryCode,
      category: cat,
      daily: item.daily.toString(),
      durationDays: String(item.durationDays || (cat === "static_isp" ? 30 : 1)),
      description: item.description || "",
      isPopular: Boolean(item.isPopular),
    })
    setEditProxyPricingOpen(true)
  }

  const handleSaveEditProxyPricing = async () => {
    if (!editingProxyPricing) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/pricing/${editingProxyPricing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: newPricing.country.trim(),
          countryCode: newPricing.countryCode.trim().toUpperCase(),
          category: newPricing.category,
          daily: Number.parseInt(newPricing.daily, 10),
          durationDays: Number.parseInt(newPricing.durationDays, 10) || 1,
          description: newPricing.description.trim(),
          isPopular: newPricing.isPopular,
          isEnabled: editingProxyPricing.isEnabled,
        }),
      })

      if (res.ok) {
        setEditProxyPricingOpen(false)
        setEditingProxyPricing(null)
        resetPricingForm()
        fetchData()
        toast({ title: "Updated", description: "Pricing updated successfully." })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update pricing:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (id: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Proxy Pricing",
      description: "This pricing configuration will be permanently deleted.",
      onConfirm: async () => {
        setSubmitting(true)
        try {
          const res = await fetch(`/api/admin/pricing/${id}`, { method: "DELETE" })
          if (res.ok) {
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData()
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to delete pricing",
              variant: "destructive",
            })
          }
        } catch (err) {
          console.error("Failed to delete pricing:", err)
          toast({
            title: "Error",
            description: "An unexpected error occurred",
            variant: "destructive",
          })
        } finally {
          setSubmitting(false)
        }
      },
    })
  }

  const handleAddEmailPricing = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/emails/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domainId: newEmailPricing.domainId,
          pricePerEmail: Number.parseInt(newEmailPricing.pricePerEmail, 10),
        }),
      })

      if (res.ok) {
        setAddEmailPricingOpen(false)
        setNewEmailPricing({ domainId: "", pricePerEmail: "" })
        fetchData()
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add email pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to add email pricing:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditEmailPricing = (item: EmailPricingItem) => {
    setEditingEmailPricing(item)
    setNewEmailPricing({
      domainId: item.domainId,
      pricePerEmail: item.pricePerEmail.toString(),
    })
    setEditEmailPricingOpen(true)
  }

  const handleSaveEditEmailPricing = async () => {
    if (!editingEmailPricing) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/emails/pricing/${editingEmailPricing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricePerEmail: Number.parseInt(newEmailPricing.pricePerEmail, 10),
        }),
      })

      if (res.ok) {
        setEditEmailPricingOpen(false)
        setEditingEmailPricing(null)
        setNewEmailPricing({ domainId: "", pricePerEmail: "" })
        fetchData()
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update email pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update email pricing:", err)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteEmailPricing = (id: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Email Pricing",
      description: "This email pricing configuration will be permanently deleted.",
      onConfirm: async () => {
        setSubmitting(true)
        try {
          const res = await fetch(`/api/admin/emails/pricing/${id}`, { method: "DELETE" })
          if (res.ok) {
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData()
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to delete email pricing",
              variant: "destructive",
            })
          }
        } catch (err) {
          console.error("Failed to delete email pricing:", err)
          toast({
            title: "Error",
            description: "An unexpected error occurred",
            variant: "destructive",
          })
        } finally {
          setSubmitting(false)
        }
      },
    })
  }

  const handleToggleEmailPricingEnabled = async (id: string, isEnabled: boolean) => {
    try {
      const res = await fetch(`/api/admin/emails/pricing/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled }),
      })
      if (res.ok) {
        fetchData()
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update email pricing",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update email pricing:", err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading pricing configuration..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-destructive/10 p-4 mb-4">
          <Mail className="h-12 w-12 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-destructive">Error Loading Data</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="proxy">Proxy Product Pricing</TabsTrigger>
          <TabsTrigger value="email">Email Pricing</TabsTrigger>
        </TabsList>

        <TabsContent value="proxy" className="space-y-6">
          <Dialog
            open={addOpen}
            onOpenChange={(open) => {
              setAddOpen(open)
              if (open) resetPricingForm()
            }}
          >
            <DialogTrigger asChild>
              <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white">
                <Plus className="mr-2 h-4 w-4" />
                Add Product Pricing
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Proxy Product Pricing</DialogTitle>
                <DialogDescription>Configure country pricing for Residential or Static ISP proxies.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={newPricing.category}
                      onValueChange={(v) =>
                        setNewPricing({
                          ...newPricing,
                          category: v as "fb_marketplace" | "residential" | "static_isp",
                          durationDays: v === "static_isp" ? "30" : "1",
                        })
                      }
                    >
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
                  <div className="space-y-2">
                    <Label>Duration (Days)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={newPricing.durationDays}
                      onChange={(e) => setNewPricing({ ...newPricing, durationDays: e.target.value })}
                      placeholder="1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Country</Label>
                    <Input
                      value={newPricing.country}
                      onChange={(e) => setNewPricing({ ...newPricing, country: e.target.value })}
                      placeholder="United States"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Country Code (ISO)</Label>
                    <Input
                      value={newPricing.countryCode}
                      onChange={(e) => setNewPricing({ ...newPricing, countryCode: e.target.value })}
                      placeholder="US"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Unit Price (KES)</Label>
                  <Input
                    type="number"
                    value={newPricing.daily}
                    onChange={(e) => setNewPricing({ ...newPricing, daily: e.target.value })}
                    placeholder="50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Short Description (optional)</Label>
                  <Input
                    value={newPricing.description}
                    onChange={(e) => setNewPricing({ ...newPricing, description: e.target.value })}
                    placeholder="High-speed residential pool with instant allocation"
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <Label className="font-semibold">Featured / Popular</Label>
                    <p className="text-xs text-muted-foreground">Highlight this location on pricing pages</p>
                  </div>
                  <Switch
                    checked={newPricing.isPopular}
                    onCheckedChange={(checked) => setNewPricing({ ...newPricing, isPopular: checked })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleAddPricing}
                  disabled={submitting || !newPricing.country || !newPricing.countryCode || !newPricing.daily}
                  className="bg-[#245BDB] hover:bg-[#1677FF] text-white"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Pricing
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <CardHeader>
              <CardTitle>Proxy Product Catalog & Pricing</CardTitle>
            </CardHeader>
            <CardContent>
              {pricing.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No pricing configured yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Country</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Unit Price</TableHead>
                        <TableHead>Term</TableHead>
                        <TableHead>Enabled</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pricing.map((item) => {
                        const isStatic = item.category === "static_isp"
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              {item.country} ({item.countryCode})
                              {item.isPopular && (
                                <Badge className="ml-2 bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px]">
                                  Popular
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {isStatic ? (
                                <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                  Section 3: Static ISP
                                </Badge>
                              ) : item.category === "fb_marketplace" ? (
                                <Badge className="bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                  Section 1: FB Marketplace
                                </Badge>
                              ) : (
                                <Badge className="bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                  Section 2: Residential
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="font-semibold">KES {item.daily}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {item.durationDays || (isStatic ? 30 : 1)} day(s)
                            </TableCell>
                            <TableCell>
                              <Switch
                                checked={item.isEnabled}
                                onCheckedChange={(checked) => handleToggleEnabled(item.id, checked)}
                              />
                            </TableCell>
                            <TableCell className="flex gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleEditProxyPricing(item)}>
                                <Edit2 className="h-4 w-4 text-blue-500" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-6">
          <Dialog open={addEmailPricingOpen} onOpenChange={setAddEmailPricingOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#245BDB] hover:bg-[#1677FF] text-white">
                <Plus className="mr-2 h-4 w-4" />
                Add Email Domain Pricing
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Email Domain Pricing</DialogTitle>
                <DialogDescription>Set price per email for a domain</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Email Domain</Label>
                  <Select
                    value={newEmailPricing.domainId}
                    onValueChange={(v) => setNewEmailPricing({ ...newEmailPricing, domainId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select domain..." />
                    </SelectTrigger>
                    <SelectContent>
                      {emailDomains.map((domain) => (
                        <SelectItem key={domain._id} value={domain._id}>
                          {domain.domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Price per Email (KES)</Label>
                  <Input
                    type="number"
                    value={newEmailPricing.pricePerEmail}
                    onChange={(e) => setNewEmailPricing({ ...newEmailPricing, pricePerEmail: e.target.value })}
                    placeholder="100"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddEmailPricing} disabled={submitting}>
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Pricing
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <CardHeader>
              <CardTitle>Email Domain Pricing</CardTitle>
            </CardHeader>
            <CardContent>
              {emailPricing.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No email pricing configured yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="whitespace-nowrap">Domain</TableHead>
                        <TableHead className="whitespace-nowrap">Price per Email</TableHead>
                        <TableHead className="whitespace-nowrap">Enabled</TableHead>
                        <TableHead className="whitespace-nowrap">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emailPricing.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="flex items-center gap-2 whitespace-nowrap">
                            <Mail className="h-4 w-4 text-[#245BDB]" />
                            {item.domain}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold">KES {item.pricePerEmail}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            <Switch
                              checked={item.isEnabled}
                              onCheckedChange={(checked) => handleToggleEmailPricingEnabled(item.id, checked)}
                            />
                          </TableCell>
                          <TableCell className="flex gap-2 whitespace-nowrap">
                            <Button variant="ghost" size="icon" onClick={() => handleEditEmailPricing(item)}>
                              <Edit2 className="h-4 w-4 text-blue-500" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteEmailPricing(item.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editProxyPricingOpen} onOpenChange={setEditProxyPricingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Proxy Product Pricing</DialogTitle>
            <DialogDescription>Update pricing configuration for {editingProxyPricing?.country}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={newPricing.category}
                  onValueChange={(v) =>
                    setNewPricing({
                      ...newPricing,
                      category: v as "fb_marketplace" | "residential" | "static_isp",
                    })
                  }
                >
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
              <div className="space-y-2">
                <Label>Duration (Days)</Label>
                <Input
                  type="number"
                  min={1}
                  value={newPricing.durationDays}
                  onChange={(e) => setNewPricing({ ...newPricing, durationDays: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Country</Label>
                <Input
                  value={newPricing.country}
                  onChange={(e) => setNewPricing({ ...newPricing, country: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Country Code</Label>
                <Input
                  value={newPricing.countryCode}
                  onChange={(e) => setNewPricing({ ...newPricing, countryCode: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Unit Price (KES)</Label>
              <Input
                type="number"
                value={newPricing.daily}
                onChange={(e) => setNewPricing({ ...newPricing, daily: e.target.value })}
                placeholder="50"
              />
            </div>
            <div className="space-y-2">
              <Label>Short Description (optional)</Label>
              <Input
                value={newPricing.description}
                onChange={(e) => setNewPricing({ ...newPricing, description: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="font-semibold">Featured / Popular</Label>
                <p className="text-xs text-muted-foreground">Highlight this location on pricing pages</p>
              </div>
              <Switch
                checked={newPricing.isPopular}
                onCheckedChange={(checked) => setNewPricing({ ...newPricing, isPopular: checked })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleSaveEditProxyPricing}
              disabled={submitting}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editEmailPricingOpen} onOpenChange={setEditEmailPricingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Email Pricing</DialogTitle>
            <DialogDescription>Update price for {editingEmailPricing?.domain}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Price Per Email (KES)</Label>
              <Input
                type="number"
                value={newEmailPricing.pricePerEmail}
                onChange={(e) => setNewEmailPricing({ ...newEmailPricing, pricePerEmail: e.target.value })}
                placeholder="10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveEditEmailPricing} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText="Delete"
        onConfirm={confirmDialog.onConfirm}
        isLoading={submitting}
        variant="destructive"
      />
    </div>
  )
}
