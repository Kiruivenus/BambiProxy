"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Loader2, Plus, Trash2, Mail, Edit2, RotateCcw, Sparkles, Layers, Globe } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import type { ProxyPackage } from "@/lib/proxy-packages-data"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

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
  const [pricing, setPricing] = useState<PricingItem[]>(() => getAdminCache("pricing_countries", []))
  const [emailDomains, setEmailDomains] = useState<EmailDomain[]>(() => getAdminCache("pricing_email_domains", []))
  const [emailPricing, setEmailPricing] = useState<EmailPricingItem[]>(() => getAdminCache("pricing_email_pricing", []))
  const [packages, setPackages] = useState<ProxyPackage[]>(() => getAdminCache("pricing_packages", []))
  const [kesRate, setKesRate] = useState<number>(() => getAdminCache("pricing_kes_rate", 130))
  const [loading, setLoading] = useState(() => !hasAdminCache("pricing_packages") && !hasAdminCache("pricing_countries"))
  const [error, setError] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [editProxyPricingOpen, setEditProxyPricingOpen] = useState(false)
  const [addEmailPricingOpen, setAddEmailPricingOpen] = useState(false)
  const [editEmailPricingOpen, setEditEmailPricingOpen] = useState(false)
  const [addPackageOpen, setAddPackageOpen] = useState(false)
  const [editPackageOpen, setEditPackageOpen] = useState(false)
  const [editingPackage, setEditingPackage] = useState<ProxyPackage | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("residential_packages")
  const [countryCategoryFilter, setCountryCategoryFilter] = useState<"all" | "fb_marketplace" | "residential" | "static_isp">("all")
  const [editingProxyPricing, setEditingProxyPricing] = useState<PricingItem | null>(null)
  const [editingEmailPricing, setEditingEmailPricing] = useState<EmailPricingItem | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({ open: false, title: "", description: "", onConfirm: () => { } })

  const [packageForm, setPackageForm] = useState({
    category: "residential" as "residential" | "static_isp" | "fb_marketplace",
    unitType: "ips" as "ips" | "gb",
    title: "",
    packageLabel: "Regular Package",
    amount: "",
    bonusAmount: "0",
    unitPriceUsd: "",
    originalUnitPriceUsd: "",
    unitPriceLabel: "",
    totalUsd: "",
    originalTotalUsd: "",
    specialOffer: "",
    discountBadge: "",
    extraBonusLabel: "--",
    validityDays: "180",
    isPopular: false,
    sortOrder: "1",
  })

  const [newPricing, setNewPricing] = useState({
    country: "",
    countryCode: "",
    category: "fb_marketplace" as "fb_marketplace" | "residential" | "static_isp",
    daily: "",
    durationDays: "1",
    description: "",
    isPopular: false,
  })

  const [newEmailPricing, setNewEmailPricing] = useState({
    domainId: "",
    pricePerEmail: "",
  })

  const fetchData = async (silent = true) => {
    if (!silent && pricing.length === 0 && emailPricing.length === 0 && packages.length === 0) {
      setLoading(true)
    }
    try {
      const [pricingRes, domainsRes, emailPricingRes, packagesRes] = await Promise.all([
        fetch("/api/admin/pricing", { cache: "no-store" }),
        fetch("/api/admin/emails/domains", { cache: "no-store" }),
        fetch("/api/admin/emails/pricing", { cache: "no-store" }),
        fetch("/api/admin/proxy-packages", { cache: "no-store" }),
      ])

      const [pricingData, domainsData, emailPricingData, packagesData] = await Promise.all([
        pricingRes.json(),
        domainsRes.json(),
        emailPricingRes.json(),
        packagesRes.json(),
      ])

      if (!pricingRes.ok) throw new Error(pricingData.error || "Failed to fetch pricing")
      if (!domainsRes.ok) throw new Error(domainsData.error || "Failed to fetch domains")
      if (!emailPricingRes.ok) throw new Error(emailPricingData.error || "Failed to fetch email pricing")

      const fetchedPricing = pricingData.pricing || []
      const fetchedDomains = domainsData.domains || []
      const fetchedEmailPricing = emailPricingData.pricing || []

      setPricing(fetchedPricing)
      setEmailDomains(fetchedDomains)
      setEmailPricing(fetchedEmailPricing)
      setAdminCache("pricing_countries", fetchedPricing)
      setAdminCache("pricing_email_domains", fetchedDomains)
      setAdminCache("pricing_email_pricing", fetchedEmailPricing)

      if (packagesData.packages && Array.isArray(packagesData.packages)) {
        setPackages(packagesData.packages)
        const rate = packagesData.kesToUsdRate || 130
        setKesRate(rate)
        setAdminCache("pricing_packages", packagesData.packages)
        setAdminCache("pricing_kes_rate", rate)
      }
      setError(null)
    } catch (err: any) {
      console.error("Failed to fetch pricing data:", err)
      if (!silent && pricing.length === 0 && packages.length === 0) setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData(true)
  }, [])

  const isModalOpen =
    addOpen ||
    editProxyPricingOpen ||
    addEmailPricingOpen ||
    editEmailPricingOpen ||
    addPackageOpen ||
    editPackageOpen ||
    confirmDialog.open ||
    submitting

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchData(silent)
    },
    {
      intervalMs: 25000,
      enabled: true,
      isPaused: isModalOpen,
    }
  )

  const handleOpenAddPackage = (cat: "residential" | "static_isp" | "fb_marketplace") => {
    setPackageForm({
      category: cat,
      unitType: cat === "static_isp" ? "gb" : "ips",
      title: "",
      packageLabel: cat === "fb_marketplace" ? "DAILY" : "Regular Package",
      amount: "1",
      bonusAmount: "0",
      unitPriceUsd: "",
      originalUnitPriceUsd: "",
      unitPriceLabel: cat === "fb_marketplace" ? "$0.69 per IP" : "",
      totalUsd: "",
      originalTotalUsd: "",
      specialOffer: cat === "fb_marketplace" ? "SPECIAL OFFER: $0.077 DISCOUNT" : "",
      discountBadge: "",
      extraBonusLabel: "--",
      validityDays: cat === "fb_marketplace" ? "1" : (cat === "static_isp" ? "30" : "180"),
      isPopular: false,
      sortOrder: String(packages.filter((p) => p.category === cat).length + 1),
    })
    setAddPackageOpen(true)
  }

  const handleOpenEditPackage = (pkg: ProxyPackage) => {
    setEditingPackage(pkg)
    setPackageForm({
      category: pkg.category,
      unitType: pkg.unitType,
      title: pkg.title,
      packageLabel: pkg.packageLabel || "Regular Package",
      amount: String(pkg.amount),
      bonusAmount: String(pkg.bonusAmount || 0),
      unitPriceUsd: String(pkg.unitPriceUsd),
      originalUnitPriceUsd: String(pkg.originalUnitPriceUsd || pkg.unitPriceUsd),
      unitPriceLabel: pkg.unitPriceLabel || "",
      totalUsd: String(pkg.totalUsd),
      originalTotalUsd: String(pkg.originalTotalUsd || pkg.totalUsd),
      specialOffer: pkg.specialOffer || "",
      discountBadge: pkg.discountBadge || "",
      extraBonusLabel: pkg.extraBonusLabel || "--",
      validityDays: String(pkg.validityDays || (pkg.category === "fb_marketplace" ? 1 : 180)),
      isPopular: Boolean(pkg.isPopular),
      sortOrder: String(pkg.sortOrder || 1),
    })
    setEditPackageOpen(true)
  }

  const handleSavePackage = async (isEditing: boolean) => {
    if (!packageForm.title || !packageForm.amount || !packageForm.unitPriceUsd || !packageForm.totalUsd) {
      toast({
        title: "Validation Error",
        description: "Please fill in title, amount, unit price, and total price.",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        category: packageForm.category,
        unitType: packageForm.unitType,
        title: packageForm.title.trim(),
        packageLabel: packageForm.packageLabel,
        amount: Number(packageForm.amount),
        bonusAmount: Number(packageForm.bonusAmount) || 0,
        unitPriceUsd: Number(packageForm.unitPriceUsd),
        originalUnitPriceUsd: Number(packageForm.originalUnitPriceUsd) || Number(packageForm.unitPriceUsd),
        unitPriceLabel: packageForm.unitPriceLabel.trim(),
        totalUsd: Number(packageForm.totalUsd),
        originalTotalUsd: Number(packageForm.originalTotalUsd) || Number(packageForm.totalUsd),
        specialOffer: packageForm.specialOffer.trim(),
        discountBadge: packageForm.discountBadge.trim(),
        extraBonusLabel: packageForm.extraBonusLabel.trim() || "--",
        validityDays: Number(packageForm.validityDays) || (packageForm.category === "fb_marketplace" ? 1 : 180),
        isPopular: packageForm.isPopular,
        sortOrder: Number(packageForm.sortOrder) || 1,
      }

      let res
      if (isEditing && editingPackage) {
        res = await fetch("/api/admin/proxy-packages", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingPackage._id || editingPackage.packageId,
            ...payload,
          }),
        })
      } else {
        res = await fetch("/api/admin/proxy-packages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      }

      if (res.ok) {
        if (isEditing) {
          setEditPackageOpen(false)
          setEditingPackage(null)
        } else {
          setAddPackageOpen(false)
        }
        fetchData()
        toast({
          title: "Package Saved",
          description: `Proxy package ${isEditing ? "updated" : "created"} successfully.`,
        })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to save package",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Error",
        description: "An unexpected network error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleTogglePackageEnabled = async (id: string, isEnabled: boolean) => {
    try {
      const res = await fetch("/api/admin/proxy-packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isEnabled }),
      })
      if (res.ok) {
        fetchData()
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update package status",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to toggle package:", err)
    }
  }

  const handleDeletePackage = (id: string, title: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Proxy Package",
      description: `Are you sure you want to delete package "${title}"? This cannot be undone.`,
      onConfirm: async () => {
        setSubmitting(true)
        try {
          const res = await fetch(`/api/admin/proxy-packages?id=${encodeURIComponent(id)}`, {
            method: "DELETE",
          })
          if (res.ok) {
            setPackages((prev) => {
              const next = prev.filter((p) => p.packageId !== id && String(p._id) !== id)
              setAdminCache("pricing_packages", next)
              return next
            })
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData(true)
            toast({ title: "Package Deleted", description: "Package removed from catalog." })
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to delete package",
              variant: "destructive",
            })
          }
        } catch {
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

  const handleResetPackageDefaults = () => {
    setConfirmDialog({
      open: true,
      title: "Reset Packages to Default",
      description:
        "This will restore all Residential IP packages and Static ISP GB packages to the exact default tiers from the specification screenshots. Any custom packages will be replaced.",
      onConfirm: async () => {
        setSubmitting(true)
        try {
          const res = await fetch("/api/admin/proxy-packages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "reset_defaults" }),
          })
          if (res.ok) {
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData()
            toast({
              title: "Packages Reset",
              description: "Default Residential and Static ISP tiers successfully restored.",
            })
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to reset packages",
              variant: "destructive",
            })
          }
        } catch {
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
          daily: Number.parseInt(newPricing.daily, 10) || 0,
          durationDays: Number.parseInt(newPricing.durationDays, 10) || (newPricing.category === "static_isp" ? 30 : 1),
          description: newPricing.description.trim() || undefined,
          isPopular: newPricing.isPopular,
        }),
      })

      if (res.ok) {
        setAddOpen(false)
        resetPricingForm()
        fetchData()
        toast({ title: "Country Saved", description: "Available proxy country added successfully." })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add country",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to add country:", err)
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
          description: data.error || "Failed to update country",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update country:", err)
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
          daily: Number.parseInt(newPricing.daily, 10) || editingProxyPricing.daily || 0,
          durationDays: Number.parseInt(newPricing.durationDays, 10) || editingProxyPricing.durationDays || 1,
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
        toast({ title: "Updated", description: "Country availability updated successfully." })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update country",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to update country:", err)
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
      title: "Delete Available Country",
      description: "This country availability configuration will be permanently removed for this proxy category.",
      onConfirm: async () => {
        setSubmitting(true)
        try {
          const res = await fetch(`/api/admin/pricing/${id}`, { method: "DELETE" })
          if (res.ok) {
            setPricing((prev) => {
              const next = prev.filter((p) => p.id !== id && String((p as any)._id) !== id)
              setAdminCache("pricing_countries", next)
              return next
            })
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData(true)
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
            setPricing((prev) => {
              const next = prev.filter((p) => p.id !== id && String((p as any)._id) !== id)
              setAdminCache("pricing_countries", next)
              return next
            })
            setConfirmDialog((prev) => ({ ...prev, open: false }))
            fetchData(true)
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

  if (loading && pricing.length === 0 && packages.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading pricing configuration..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  if (error && pricing.length === 0 && packages.length === 0) {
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

  const renderPackageTable = (category: "residential" | "static_isp" | "fb_marketplace") => {
    const isResidential = category === "residential"
    const isFbMarketplace = category === "fb_marketplace"
    const catPackages = packages.filter((p) => p.category === category)

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isFbMarketplace ? "bg-[#1877F2]" : isResidential ? "bg-blue-500" : "bg-emerald-500"
                }`}
              />
              {isFbMarketplace
                ? "Facebook Marketplace Dedicated Plans (Daily, Weekly, Monthly)"
                : isResidential
                ? "Residential Proxies (IP Pool Packages)"
                : "Static Residential / ISP Proxies (GB Bandwidth Packages)"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isFbMarketplace
                ? "Manage Facebook Marketplace pricing cards (Daily, Weekly, Monthly), rates, discounts, and active availability."
                : isResidential
                ? "Customer buy page matrix displays IPs amount, unit price, discounts, and popular badges."
                : "Customer buy page matrix displays GB quotas, unit rates, 30-day validity, and bonuses."}{" "}
              Exchange rate: 1 USD ≈ {kesRate} KES.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetPackageDefaults}
              disabled={submitting}
              className="text-xs font-semibold rounded-xl border-slate-200 dark:border-[#181D29] hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300 cursor-pointer"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset Defaults
            </Button>
            <Button
              size="sm"
              onClick={() => handleOpenAddPackage(category)}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add {isFbMarketplace ? "Marketplace Plan" : isResidential ? "IP Package" : "GB Package"}
            </Button>
          </div>
        </div>

        <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black rounded-2xl overflow-hidden shadow-xs">
          <CardHeader className="py-3.5 px-4 sm:px-6 border-b border-slate-100 dark:border-[#181D29] flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#245BDB]" />
              Active {isFbMarketplace ? "FB Marketplace Plans" : isResidential ? "IP Packages" : "GB Packages"} ({catPackages.length} {isFbMarketplace ? "Plans" : "Tiers"})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {catPackages.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-zinc-400 text-xs sm:text-sm">
                No packages found for this category. Click &quot;Reset Defaults&quot; to restore the screenshot packages.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-100 dark:border-[#181D29] hover:bg-transparent">
                      <TableHead className="text-xs font-bold">Tier / Title</TableHead>
                      <TableHead className="text-xs font-bold">
                        {isFbMarketplace ? "Access Duration" : `Allocation (${isResidential ? "IPs" : "GB"})`}
                      </TableHead>
                      <TableHead className="text-xs font-bold">
                        Unit Rate
                      </TableHead>
                      <TableHead className="text-xs font-bold">Total Price (USD &amp; KES)</TableHead>
                      {!isResidential && <TableHead className="text-xs font-bold">Validity</TableHead>}
                      <TableHead className="text-xs font-bold">Special Offer / Discount</TableHead>
                      <TableHead className="text-xs font-bold">Featured</TableHead>
                      <TableHead className="text-xs font-bold">Enabled</TableHead>
                      <TableHead className="text-xs font-bold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {catPackages.map((pkg) => {
                      const totalKes = pkg.totalKes || Math.round(pkg.totalUsd * kesRate)
                      const pkgId = pkg._id ? String(pkg._id) : pkg.packageId

                      return (
                        <TableRow
                          key={pkg.packageId || pkgId}
                          className="border-b border-slate-100 dark:border-[#181D29] hover:bg-slate-50/50 dark:hover:bg-zinc-950/50"
                        >
                          <TableCell className="font-bold text-xs sm:text-sm">
                            <div className="flex items-center gap-2">
                              <span>{pkg.title}</span>
                              {pkg.isPopular && (
                                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-black">
                                  <Sparkles className="mr-1 h-2.5 w-2.5" />
                                  Popular
                                </Badge>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground block font-normal">
                              {pkg.packageLabel || "Regular Package"} &bull; Sort: {pkg.sortOrder || 1}
                            </span>
                          </TableCell>

                          <TableCell className="text-xs font-semibold">
                            <span>
                              {pkg.category === "fb_marketplace"
                                ? pkg.displayQuantity || `${pkg.amount} IP`
                                : `${pkg.amount.toLocaleString()} ${pkg.unitType === "gb" ? "GB" : "IPs"}`}
                            </span>
                            {Boolean(pkg.bonusAmount && pkg.bonusAmount > 0) && (
                              <span className="text-[11px] text-blue-500 font-bold block">
                                +{pkg.bonusAmount?.toLocaleString()} bonus
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-xs font-semibold">
                            <div>
                              {pkg.unitPriceLabel || `$${pkg.unitPriceUsd?.toFixed(3).replace(/\.?0+$/, "") || pkg.unitPriceUsd}`}
                            </div>
                            {pkg.originalUnitPriceUsd && pkg.originalUnitPriceUsd > pkg.unitPriceUsd && (
                              <div className="text-[10px] text-muted-foreground line-through">
                                ${pkg.originalUnitPriceUsd?.toFixed(2)}
                              </div>
                            )}
                          </TableCell>

                          <TableCell className="text-xs font-semibold">
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-slate-900 dark:text-white">
                                ${pkg.totalUsd.toLocaleString()}
                              </span>
                              {pkg.originalTotalUsd && pkg.originalTotalUsd > pkg.totalUsd && (
                                <span className="text-[10px] text-muted-foreground line-through">
                                  ${pkg.originalTotalUsd.toLocaleString()}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              ≈ KES {totalKes.toLocaleString()}
                            </div>
                          </TableCell>

                          {!isResidential && (
                            <TableCell className="text-xs text-muted-foreground">
                              {pkg.category === "fb_marketplace"
                                ? pkg.displayQuantity || `${pkg.validityDays} days`
                                : `${pkg.validityDays || 180} days`}
                            </TableCell>
                          )}

                          <TableCell className="text-xs">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {pkg.specialOffer && (
                                <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-black">
                                  {pkg.specialOffer}
                                </Badge>
                              )}
                              {pkg.discountBadge && (
                                <Badge className="bg-[#84CC16]/20 text-[#65A30D] dark:text-[#84CC16] border border-[#84CC16]/30 text-[10px] font-black">
                                  {pkg.discountBadge}
                                </Badge>
                              )}
                              {pkg.extraBonusLabel && pkg.extraBonusLabel !== "--" && (
                                <Badge className="bg-blue-600 text-white text-[10px] font-black">
                                  {pkg.extraBonusLabel}
                                </Badge>
                              )}
                              {!pkg.specialOffer && !pkg.discountBadge && (!pkg.extraBonusLabel || pkg.extraBonusLabel === "--") && (
                                <span className="text-muted-foreground text-xs">--</span>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            <Switch
                              checked={Boolean(pkg.isPopular)}
                              onCheckedChange={async (checked) => {
                                await fetch("/api/admin/proxy-packages", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: pkgId, isPopular: checked }),
                                })
                                fetchData()
                              }}
                            />
                          </TableCell>

                          <TableCell>
                            <Switch
                              checked={pkg.isEnabled}
                              onCheckedChange={(checked) => handleTogglePackageEnabled(pkgId, checked)}
                            />
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEditPackage(pkg)}
                                className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10 cursor-pointer"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeletePackage(pkgId, pkg.title)}
                                className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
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
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Pricing & Rate Management</h2>
          <p className="text-xs text-muted-foreground">Proxy location rates, durations, and email domain pricing</p>
        </div>
        <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-5">
          <TabsTrigger value="residential_packages">Residential (IPs)</TabsTrigger>
          <TabsTrigger value="static_isp_packages">Static ISP (GBs)</TabsTrigger>
          <TabsTrigger value="fb_marketplace_packages">FB Marketplace Plans</TabsTrigger>
          <TabsTrigger value="proxy">Available Countries</TabsTrigger>
          <TabsTrigger value="email">Email Pricing</TabsTrigger>
        </TabsList>

        <TabsContent value="residential_packages" className="space-y-6">
          {renderPackageTable("residential")}
        </TabsContent>

        <TabsContent value="static_isp_packages" className="space-y-6">
          {renderPackageTable("static_isp")}
        </TabsContent>

        <TabsContent value="fb_marketplace_packages" className="space-y-6">
          {renderPackageTable("fb_marketplace")}
        </TabsContent>

        <TabsContent value="proxy" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
                  Add Available Country
                </Button>
              </DialogTrigger>
              <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
                <DialogHeader>
                  <DialogTitle className="text-base sm:text-lg font-bold">Add Available Country</DialogTitle>
                  <DialogDescription className="text-xs">
                    Configure which proxy category this country is available for. Package prices are set on their respective pricing tabs.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-3">
                  {/* 1. Category */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Proxy Category</Label>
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

                  {/* 2. Country & Country Code */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Country Name</Label>
                      <Input
                        value={newPricing.country}
                        onChange={(e) => setNewPricing({ ...newPricing, country: e.target.value })}
                        placeholder="e.g. United States"
                        className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Country Code (ISO)</Label>
                      <Input
                        value={newPricing.countryCode}
                        onChange={(e) => setNewPricing({ ...newPricing, countryCode: e.target.value.toUpperCase() })}
                        placeholder="e.g. US"
                        maxLength={3}
                        className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono uppercase"
                      />
                    </div>
                  </div>

                  {/* 3. Description */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Short Description (optional)</Label>
                    <Input
                      value={newPricing.description}
                      onChange={(e) => setNewPricing({ ...newPricing, description: e.target.value })}
                      placeholder="High-speed residential pool with instant allocation"
                      className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                    />
                  </div>

                  {/* 4. Featured Toggle */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-black p-3.5">
                    <div>
                      <Label className="text-xs font-bold text-slate-900 dark:text-white">Featured / Popular</Label>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Highlight this location on checkout selection</p>
                    </div>
                    <Switch
                      checked={newPricing.isPopular}
                      onCheckedChange={(checked) => setNewPricing({ ...newPricing, isPopular: checked })}
                    />
                  </div>
                </div>
                <DialogFooter className="gap-2 sm:gap-0 pt-2">
                  <Button
                    onClick={handleAddPricing}
                    disabled={submitting || !newPricing.country || !newPricing.countryCode}
                    className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Country
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-[#121622] p-1 rounded-xl border border-slate-200 dark:border-[#1F2433]">
              <button
                type="button"
                onClick={() => setCountryCategoryFilter("all")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  countryCategoryFilter === "all"
                    ? "bg-white dark:bg-[#202738] text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                All ({pricing.length})
              </button>
              <button
                type="button"
                onClick={() => setCountryCategoryFilter("fb_marketplace")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  countryCategoryFilter === "fb_marketplace"
                    ? "bg-[#245BDB] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                FB Marketplace ({pricing.filter((p) => p.category === "fb_marketplace").length})
              </button>
              <button
                type="button"
                onClick={() => setCountryCategoryFilter("residential")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  countryCategoryFilter === "residential"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Residential ({pricing.filter((p) => !p.category || p.category === "residential").length})
              </button>
              <button
                type="button"
                onClick={() => setCountryCategoryFilter("static_isp")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  countryCategoryFilter === "static_isp"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Static ISP ({pricing.filter((p) => p.category === "static_isp").length})
              </button>
            </div>
          </div>

          <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-[#245BDB]" />
                Available Proxy Countries &amp; Locations
              </CardTitle>
              <CardDescription className="text-xs">
                Manage which countries are available for customers to select for each proxy category. Package rates and pricing are configured on the package tabs above.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pricing.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No available countries configured yet. Click "+ Add Available Country" to configure proxy countries.
                </p>
              ) : pricing.filter((item) => countryCategoryFilter === "all" || (item.category || "residential") === countryCategoryFilter).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No countries configured for this category filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Country</TableHead>
                        <TableHead>Proxy Category</TableHead>
                        <TableHead>Status / Available</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pricing
                        .filter((item) => countryCategoryFilter === "all" || (item.category || "residential") === countryCategoryFilter)
                        .map((item) => {
                          const isStatic = item.category === "static_isp"
                          return (
                            <TableRow key={item.id}>
                              <TableCell className="font-medium">
                                <span className="font-bold text-slate-900 dark:text-white">{item.country}</span>
                                <span className="ml-1.5 font-mono text-xs text-muted-foreground uppercase">({item.countryCode})</span>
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
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Switch
                                    checked={item.isEnabled}
                                    onCheckedChange={(checked) => handleToggleEnabled(item.id, checked)}
                                  />
                                  <span className="text-xs text-muted-foreground">
                                    {item.isEnabled ? "Available" : "Disabled"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="flex gap-2">
                                <Button variant="ghost" size="icon" onClick={() => handleEditProxyPricing(item)} title="Edit Country">
                                  <Edit2 className="h-4 w-4 text-blue-500" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} title="Delete Country">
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
            <DialogContent className="w-full sm:max-w-lg md:max-w-xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg font-bold">Add Email Domain Pricing</DialogTitle>
                <DialogDescription className="text-xs">Set price per email for a domain</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Domain</Label>
                  <Select
                    value={newEmailPricing.domainId}
                    onValueChange={(v) => setNewEmailPricing({ ...newEmailPricing, domainId: v })}
                  >
                    <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                      <SelectValue placeholder="Select domain..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                      {emailDomains.map((domain) => (
                        <SelectItem key={domain._id} value={domain._id}>
                          {domain.domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Price per Email (KES)</Label>
                  <Input
                    type="number"
                    value={newEmailPricing.pricePerEmail}
                    onChange={(e) => setNewEmailPricing({ ...newEmailPricing, pricePerEmail: e.target.value })}
                    placeholder="100"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  onClick={handleAddEmailPricing}
                  disabled={submitting || !newEmailPricing.domainId || !newEmailPricing.pricePerEmail}
                  className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
                >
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
        <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Edit Available Country</DialogTitle>
            <DialogDescription className="text-xs">
              Update country availability settings for {editingProxyPricing?.country}. Package rates and pricing are configured on the package tabs.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            {/* 1. Category */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Proxy Category</Label>
              <Select
                value={newPricing.category}
                onValueChange={(v) =>
                  setNewPricing({
                    ...newPricing,
                    category: v as "fb_marketplace" | "residential" | "static_isp",
                  })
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

            {/* 2. Country & Country Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Country Name</Label>
                <Input
                  value={newPricing.country}
                  onChange={(e) => setNewPricing({ ...newPricing, country: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Country Code</Label>
                <Input
                  value={newPricing.countryCode}
                  onChange={(e) => setNewPricing({ ...newPricing, countryCode: e.target.value.toUpperCase() })}
                  maxLength={3}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-mono uppercase"
                />
              </div>
            </div>

            {/* 3. Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Short Description (optional)</Label>
              <Input
                value={newPricing.description}
                onChange={(e) => setNewPricing({ ...newPricing, description: e.target.value })}
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
              />
            </div>

            {/* 4. Featured Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-black p-3.5">
              <div>
                <Label className="text-xs font-bold text-slate-900 dark:text-white">Featured / Popular</Label>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Highlight this location on checkout selection</p>
              </div>
              <Switch
                checked={newPricing.isPopular}
                onCheckedChange={(checked) => setNewPricing({ ...newPricing, isPopular: checked })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              onClick={handleSaveEditProxyPricing}
              disabled={submitting || !newPricing.country || !newPricing.countryCode}
              className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm cursor-pointer"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editEmailPricingOpen} onOpenChange={setEditEmailPricingOpen}>
        <DialogContent className="w-full sm:max-w-lg md:max-w-xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">Edit Email Pricing</DialogTitle>
            <DialogDescription className="text-xs">Update price for {editingEmailPricing?.domain}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Price Per Email (KES)</Label>
              <Input
                type="number"
                value={newEmailPricing.pricePerEmail}
                onChange={(e) => setNewEmailPricing({ ...newEmailPricing, pricePerEmail: e.target.value })}
                placeholder="10"
                className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              onClick={handleSaveEditEmailPricing}
              disabled={submitting || !newEmailPricing.pricePerEmail}
              className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Package Add / Edit Modal */}
      <Dialog
        open={addPackageOpen || editPackageOpen}
        onOpenChange={(open) => {
          if (!open) {
            setAddPackageOpen(false)
            setEditPackageOpen(false)
            setEditingPackage(null)
          }
        }}
      >
        <DialogContent className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold">
              {editingPackage ? "Edit" : "Add"}{" "}
              {packageForm.category === "residential" ? "Residential IP" : "Static ISP GB"} Package
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure tier amounts, unit rates, and pricing badges matching customer purchase matrix.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Category Indicator */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-black border border-slate-200 dark:border-[#181D29] flex items-center justify-between text-xs font-semibold">
              <span className="text-muted-foreground">Category Mode:</span>
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    packageForm.category === "fb_marketplace"
                      ? "bg-[#1877F2]"
                      : packageForm.category === "residential"
                      ? "bg-blue-500"
                      : "bg-emerald-500"
                  }`}
                />
                {packageForm.category === "fb_marketplace"
                  ? "FB Marketplace Plan (Daily, Weekly, Monthly)"
                  : packageForm.category === "residential"
                  ? "Section 2: Premium Residential (Unit: IPs)"
                  : "Section 3: Static Residential / ISP (Unit: GB)"}
              </span>
            </div>

            {/* Row 1: Title & Package Label */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Package Title *</Label>
                <Input
                  value={packageForm.title}
                  onChange={(e) => setPackageForm({ ...packageForm, title: e.target.value })}
                  placeholder={packageForm.category === "residential" ? "e.g. 1000+500 IPs" : "e.g. 50 + 5 GB"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Package Label Tag</Label>
                <Input
                  value={packageForm.packageLabel}
                  onChange={(e) => setPackageForm({ ...packageForm, packageLabel: e.target.value })}
                  placeholder="Regular Package"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 2: Base Amount & Bonus Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Base {packageForm.unitType === "gb" ? "GB" : "IPs"} Amount *
                </Label>
                <Input
                  type="number"
                  value={packageForm.amount}
                  onChange={(e) => setPackageForm({ ...packageForm, amount: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "50" : "1000"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Extra Bonus {packageForm.unitType === "gb" ? "GB" : "IPs"}
                </Label>
                <Input
                  type="number"
                  value={packageForm.bonusAmount}
                  onChange={(e) => setPackageForm({ ...packageForm, bonusAmount: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "5" : "500"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 3: Unit Price & Original Unit Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Unit Price ($ USD / {packageForm.unitType === "gb" ? "GB" : "IP"}) *
                </Label>
                <Input
                  type="number"
                  step="0.001"
                  value={packageForm.unitPriceUsd}
                  onChange={(e) => setPackageForm({ ...packageForm, unitPriceUsd: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "2.10" : "0.084"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Original Unit Price ($ Strikethrough)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={packageForm.originalUnitPriceUsd}
                  onChange={(e) => setPackageForm({ ...packageForm, originalUnitPriceUsd: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "3.00" : "0.12"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 4: Total Price & Original Total Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Total Price ($ USD) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={packageForm.totalUsd}
                  onChange={(e) => setPackageForm({ ...packageForm, totalUsd: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "105" : "126"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
                {packageForm.totalUsd && (
                  <p className="text-[10px] text-muted-foreground">
                    ≈ KES {Math.round(Number(packageForm.totalUsd) * kesRate).toLocaleString()}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Original Total ($ Strikethrough)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={packageForm.originalTotalUsd}
                  onChange={(e) => setPackageForm({ ...packageForm, originalTotalUsd: e.target.value })}
                  placeholder={packageForm.unitType === "gb" ? "150" : "180"}
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 5: Discount Badge & Extra Bonus Pill */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Discount Badge (Green Pill)</Label>
                <Input
                  value={packageForm.discountBadge}
                  onChange={(e) => setPackageForm({ ...packageForm, discountBadge: e.target.value })}
                  placeholder="e.g. -$54 or -$45"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Extra Bonus Pill Label</Label>
                <Input
                  value={packageForm.extraBonusLabel}
                  onChange={(e) => setPackageForm({ ...packageForm, extraBonusLabel: e.target.value })}
                  placeholder="e.g. 500 IPS or 5.00 GB"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 6: Validity Days & Sort Order */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Validity Period (Days)</Label>
                <Input
                  type="number"
                  value={packageForm.validityDays}
                  onChange={(e) => setPackageForm({ ...packageForm, validityDays: e.target.value })}
                  placeholder="180"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Display Sort Order</Label>
                <Input
                  type="number"
                  value={packageForm.sortOrder}
                  onChange={(e) => setPackageForm({ ...packageForm, sortOrder: e.target.value })}
                  placeholder="1"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Special Offer Highlight & Custom Unit Rate Label */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Special Offer Highlight Banner</Label>
                <Input
                  value={packageForm.specialOffer}
                  onChange={(e) => setPackageForm({ ...packageForm, specialOffer: e.target.value })}
                  placeholder="e.g. SPECIAL OFFER: $0.077 DISCOUNT"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Custom Unit Rate Label</Label>
                <Input
                  value={packageForm.unitPriceLabel}
                  onChange={(e) => setPackageForm({ ...packageForm, unitPriceLabel: e.target.value })}
                  placeholder="e.g. $0.69 per IP per day"
                  className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm font-semibold"
                />
              </div>
            </div>

            {/* Row 7: Most Popular Flag */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-black">
              <div>
                <Label className="text-xs font-semibold">Featured &quot;Most Popular&quot; Package</Label>
                <p className="text-[11px] text-muted-foreground">Highlight this package with prominent green/blue glow and tag.</p>
              </div>
              <Switch
                checked={packageForm.isPopular}
                onCheckedChange={(checked) => setPackageForm({ ...packageForm, isPopular: checked })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setAddPackageOpen(false)
                setEditPackageOpen(false)
                setEditingPackage(null)
              }}
              disabled={submitting}
              className="rounded-xl border-slate-200 dark:border-[#181D29] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={() => handleSavePackage(Boolean(editingPackage))}
              disabled={submitting}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white rounded-xl font-bold cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                editingPackage ? "Save Changes" : "Create Package"
              )}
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
