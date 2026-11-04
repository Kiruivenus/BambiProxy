"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, Plus, Trash2, Mail, Edit2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface EmailDomain {
  _id: string
  domain: string
  type: "gmail" | "rayproxy"
  server?: string
}

interface EmailItem {
  id: string
  emailAddress: string
  domain: string
  status: "available" | "sold" | "reserved"
}

export function EmailManagement() {
  const { toast } = useToast()
  const [domains, setDomains] = useState<EmailDomain[]>(() => getAdminCache("email_domains", []))
  const [emails, setEmails] = useState<EmailItem[]>(() => getAdminCache("email_items", []))
  const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("email_domains") && !hasAdminCache("email_items"))
  const [error, setError] = useState<string | null>(null)
  const [addDomainOpen, setAddDomainOpen] = useState(false)
  const [editDomainOpen, setEditDomainOpen] = useState(false)
  const [addEmailOpen, setAddEmailOpen] = useState(false)
  const [editEmailOpen, setEditEmailOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("domains")
  const [editingDomain, setEditingDomain] = useState<EmailDomain | null>(null)
  const [editingEmail, setEditingEmail] = useState<EmailItem | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({ open: false, title: "", description: "", onConfirm: () => { } })

  const [newDomain, setNewDomain] = useState({
    domain: "",
    type: "gmail" as "gmail" | "rayproxy",
    server: "",
  })

  const [newEmail, setNewEmail] = useState({
    emailAddress: "",
    password: "",
    domainId: "",
  })

  const fetchData = async (silent = true) => {
    if (!silent && domains.length === 0 && emails.length === 0) {
      setLoading(true)
    }
    try {
      const [domainsRes, emailsRes] = await Promise.all([
        fetch("/api/admin/emails/domains"),
        fetch("/api/admin/emails"),
      ])

      const domainsData = await domainsRes.json()
      const emailsData = await emailsRes.json()

      if (!domainsRes.ok) throw new Error(domainsData.error || "Failed to fetch domains")
      if (!emailsRes.ok) throw new Error(emailsData.error || "Failed to fetch emails")

      const fetchedDomains = domainsData.domains || []
      const fetchedEmails = emailsData.emails || []
      setDomains(fetchedDomains)
      setEmails(fetchedEmails)
      setAdminCache("email_domains", fetchedDomains)
      setAdminCache("email_items", fetchedEmails)
      setError(null)
    } catch (error: any) {
      console.error("Failed to fetch email data:", error)
      if (!silent && domains.length === 0 && emails.length === 0) setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData(true)
  }, [])

  const isModalOpen =
    addDomainOpen ||
    editDomainOpen ||
    addEmailOpen ||
    editEmailOpen ||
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

  const handleAddDomain = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/emails/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDomain),
      })

      if (res.ok) {
        setAddDomainOpen(false)
        setNewDomain({ domain: "", type: "gmail", server: "" })
        fetchData(true)
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add domain",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to add domain:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddEmail = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEmail),
      })

      if (res.ok) {
        setAddEmailOpen(false)
        setNewEmail({ emailAddress: "", password: "", domainId: "" })
        fetchData(true)
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to add email account",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to add email:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditDomain = (domain: EmailDomain) => {
    setEditingDomain(domain)
    setNewDomain({
      domain: domain.domain,
      type: domain.type,
      server: domain.server || "",
    })
    setEditDomainOpen(true)
  }

  const handleSaveEditDomain = async () => {
    if (!editingDomain) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/emails/domains/${editingDomain._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDomain),
      })

      if (res.ok) {
        setEditDomainOpen(false)
        setEditingDomain(null)
        setNewDomain({ domain: "", type: "gmail", server: "" })
        fetchData(true)
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update domain",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to update domain:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteDomain = (id: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Email Domain",
      description: "This action cannot be undone. All associated emails will be affected.",
      onConfirm: async () => {
        // Optimistic update
        const updated = domains.filter((d) => d._id !== id)
        setDomains(updated)
        setAdminCache("email_domains", updated)
        try {
          const res = await fetch(`/api/admin/emails/domains/${id}`, { method: "DELETE" })
          if (res.ok) {
            fetchData(true)
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to delete domain",
              variant: "destructive",
            })
            fetchData(true)
          }
        } catch (error) {
          console.error("Failed to delete domain:", error)
          toast({
            title: "Error",
            description: "An unexpected error occurred",
            variant: "destructive",
          })
          fetchData(true)
        }
      },
    })
  }

  const handleEditEmail = (email: EmailItem) => {
    setEditingEmail(email)
    setNewEmail({
      emailAddress: email.emailAddress,
      password: "",
      domainId: "",
    })
    setEditEmailOpen(true)
  }

  const handleSaveEditEmail = async () => {
    if (!editingEmail) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/emails/${editingEmail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newEmail.password }),
      })

      if (res.ok) {
        setEditEmailOpen(false)
        setEditingEmail(null)
        setNewEmail({ emailAddress: "", password: "", domainId: "" })
        fetchData(true)
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update email account",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to update email:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteEmail = (id: string) => {
    setConfirmDialog({
      open: true,
      title: "Delete Email Account",
      description: "This email account will be permanently deleted. This action cannot be undone.",
      onConfirm: async () => {
        // Optimistic update
        const updated = emails.filter((e) => e.id !== id)
        setEmails(updated)
        setAdminCache("email_items", updated)
        try {
          const res = await fetch(`/api/admin/emails/${id}`, { method: "DELETE" })
          if (res.ok) {
            fetchData(true)
          } else {
            const data = await res.json()
            toast({
              title: "Error",
              description: data.error || "Failed to delete email account",
              variant: "destructive",
            })
            fetchData(true)
          }
        } catch (error) {
          console.error("Failed to delete email:", error)
          toast({
            title: "Error",
            description: "An unexpected error occurred",
            variant: "destructive",
          })
          fetchData(true)
        }
      },
    })
  }

  if (loading && domains.length === 0 && emails.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading email configs..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  if (error && domains.length === 0 && emails.length === 0) {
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Email Inventory & Domain Management</h2>
          <p className="text-xs text-muted-foreground">Manage custom email domains, stock inventory, and account statuses</p>
        </div>
        <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="domains">Email Domains</TabsTrigger>
          <TabsTrigger value="emails">Email Accounts</TabsTrigger>
        </TabsList>

        <TabsContent value="domains" className="mt-6 space-y-6">
          <Dialog open={addDomainOpen} onOpenChange={setAddDomainOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Email Domain
              </Button>
            </DialogTrigger>
            <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg font-bold">Add Email Domain</DialogTitle>
                <DialogDescription className="text-xs">Add a new email domain for users to purchase from</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Domain Name</Label>
                  <Input
                    value={newDomain.domain}
                    onChange={(e) => setNewDomain({ ...newDomain, domain: e.target.value })}
                    placeholder="gmail.com or custom-domain.com"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Type</Label>
                  <Select value={newDomain.type} onValueChange={(v) => setNewDomain({ ...newDomain, type: v as "gmail" | "rayproxy" })}>
                    <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                      <SelectItem value="gmail">Gmail</SelectItem>
                      <SelectItem value="rayproxy">Bambi Proxy SMTP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {newDomain.type === "rayproxy" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">SMTP Server</Label>
                    <Input
                      value={newDomain.server}
                      onChange={(e) => setNewDomain({ ...newDomain, server: e.target.value })}
                      placeholder="smtp.example.com"
                      className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                    />
                  </div>
                )}
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  onClick={handleAddDomain}
                  disabled={submitting || !newDomain.domain}
                  className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Domain
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={editDomainOpen} onOpenChange={setEditDomainOpen}>
            <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg font-bold">Edit Email Domain</DialogTitle>
                <DialogDescription className="text-xs">Update email domain details</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Domain Name</Label>
                  <Input
                    value={newDomain.domain}
                    onChange={(e) => setNewDomain({ ...newDomain, domain: e.target.value })}
                    placeholder="gmail.com or custom-domain.com"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Type</Label>
                  <Select value={newDomain.type} onValueChange={(v) => setNewDomain({ ...newDomain, type: v as "gmail" | "rayproxy" })}>
                    <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                      <SelectItem value="gmail">Gmail</SelectItem>
                      <SelectItem value="rayproxy">Bambi Proxy SMTP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {newDomain.type === "rayproxy" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">SMTP Server</Label>
                    <Input
                      value={newDomain.server}
                      onChange={(e) => setNewDomain({ ...newDomain, server: e.target.value })}
                      placeholder="smtp.example.com"
                      className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                    />
                  </div>
                )}
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  onClick={handleSaveEditDomain}
                  disabled={submitting || !newDomain.domain}
                  className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <CardHeader className="p-4 sm:p-6 pb-2">
              <CardTitle className="text-base sm:text-lg">Available Email Domains</CardTitle>
            </CardHeader>
            <CardContent className="p-0 sm:p-6">
              {domains.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 text-xs sm:text-sm">No domains configured yet</p>
              ) : (
                <div className="overflow-x-auto border-t sm:border border-slate-200 dark:border-[#181D29] sm:rounded-xl">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-slate-200 dark:border-[#181D29]">
                        <TableHead className="whitespace-nowrap">Domain</TableHead>
                        <TableHead className="whitespace-nowrap">Type</TableHead>
                        <TableHead className="whitespace-nowrap">Server</TableHead>
                        <TableHead className="whitespace-nowrap">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {domains.map((domain) => (
                        <TableRow key={domain._id} className="border-b border-slate-100 dark:border-[#181D29]">
                          <TableCell className="flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm font-medium">
                            <Mail className="h-4 w-4 text-accent" />
                            {domain.domain}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-accent">
                              {domain.type === "gmail" ? "Gmail" : "Bambi Proxy SMTP"}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{domain.server || "-"}</TableCell>
                          <TableCell className="flex gap-2 whitespace-nowrap">
                            <Button variant="ghost" size="icon" onClick={() => handleEditDomain(domain)}>
                              <Edit2 className="h-4 w-4 text-blue-500" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteDomain(domain._id)}>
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

        <TabsContent value="emails" className="mt-6 space-y-6">
          <Dialog open={addEmailOpen} onOpenChange={setAddEmailOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Email Account
              </Button>
            </DialogTrigger>
            <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg font-bold">Add Email Account</DialogTitle>
                <DialogDescription className="text-xs">Add a new email account to sell to users</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <Input
                    value={newEmail.emailAddress}
                    onChange={(e) => setNewEmail({ ...newEmail, emailAddress: e.target.value })}
                    placeholder="user@example.com"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Password</Label>
                  <Input
                    type="password"
                    value={newEmail.password}
                    onChange={(e) => setNewEmail({ ...newEmail, password: e.target.value })}
                    placeholder="••••••••"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Domain</Label>
                  <Select value={newEmail.domainId} onValueChange={(v) => setNewEmail({ ...newEmail, domainId: v })}>
                    <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm">
                      <SelectValue placeholder="Select domain..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-black border border-slate-200 dark:border-[#181D29]">
                      {domains.map((domain) => (
                        <SelectItem key={domain._id} value={domain._id}>
                          {domain.domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  onClick={handleAddEmail}
                  disabled={submitting || !newEmail.emailAddress || !newEmail.password || !newEmail.domainId}
                  className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Email
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={editEmailOpen} onOpenChange={setEditEmailOpen}>
            <DialogContent className="w-full sm:max-w-xl md:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl p-5 sm:p-7 bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg font-bold">Edit Email Account</DialogTitle>
                <DialogDescription className="text-xs">Update email account details</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <Input
                    value={newEmail.emailAddress}
                    onChange={(e) => setNewEmail({ ...newEmail, emailAddress: e.target.value })}
                    placeholder="user@example.com"
                    disabled
                    className="h-10 rounded-xl bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">Email address cannot be changed</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Password (leave empty to keep current)</Label>
                  <Input
                    type="password"
                    value={newEmail.password}
                    onChange={(e) => setNewEmail({ ...newEmail, password: e.target.value })}
                    placeholder="••••••••"
                    className="h-10 rounded-xl bg-slate-50 dark:bg-black border-slate-200 dark:border-[#181D29] text-xs sm:text-sm"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  onClick={handleSaveEditEmail}
                  disabled={submitting}
                  className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs sm:text-sm"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
            <CardHeader className="p-4 sm:p-6 pb-2">
              <CardTitle className="text-base sm:text-lg">Email Accounts</CardTitle>
            </CardHeader>
            <CardContent className="p-0 sm:p-6">
              {emails.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 text-xs sm:text-sm">No emails added yet</p>
              ) : (
                <div className="overflow-x-auto border-t sm:border border-slate-200 dark:border-[#181D29] sm:rounded-xl">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-slate-200 dark:border-[#181D29]">
                        <TableHead className="whitespace-nowrap">Email</TableHead>
                        <TableHead className="whitespace-nowrap">Domain</TableHead>
                        <TableHead className="whitespace-nowrap">Status</TableHead>
                        <TableHead className="whitespace-nowrap">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emails.map((email) => (
                        <TableRow key={email.id} className="border-b border-slate-100 dark:border-[#181D29]">
                          <TableCell className="font-mono text-xs sm:text-sm whitespace-nowrap">{email.emailAddress}</TableCell>
                          <TableCell className="whitespace-nowrap text-xs sm:text-sm">{email.domain}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold ${email.status === "available"
                                  ? "bg-green-500/10 text-green-500"
                                  : email.status === "sold"
                                    ? "bg-blue-500/10 text-blue-500"
                                    : "bg-yellow-500/10 text-yellow-500"
                                }`}
                            >
                              {email.status}
                            </span>
                          </TableCell>
                          <TableCell className="flex gap-2 whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditEmail(email)}
                            >
                              <Edit2 className="h-4 w-4 text-blue-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteEmail(email.id)}
                            >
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
