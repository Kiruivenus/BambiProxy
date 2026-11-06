"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Loader2,
  Search,
  UserX,
  UserCheck,
  Shield,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  Coins,
  ShieldAlert,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  History,
  Calendar,
  Mail,
  User as UserIcon,
  Plus,
  Minus,
  Sliders,
} from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface User {
  id: string
  email: string
  name: string
  role: "user" | "admin" | "superadmin"
  balance: number
  isBanned: boolean
  isSuspended: boolean
  status: "active" | "suspended" | "banned"
  createdAt: string
}

export function UserManagement() {
  const { toast } = useToast()
  const [users, setUsers] = useState<User[]>(() => getAdminCache("users", []))
  const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("users"))
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "suspended" | "banned" | "admin">("all")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Status Confirmation Dialog (Ban / Unban / Suspend / Unsuspend)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    user: User | null
    action: "ban" | "unban" | "suspend" | "unsuspend"
  }>({
    open: false,
    user: null,
    action: "ban",
  })

  // Adjust Balance Modal
  const [balanceModal, setBalanceModal] = useState<{
    open: boolean
    user: User | null
    type: "add" | "deduct" | "set"
    amount: string
    note: string
    submitting: boolean
  }>({
    open: false,
    user: null,
    type: "add",
    amount: "",
    note: "",
    submitting: false,
  })

  // Change Role Modal
  const [roleModal, setRoleModal] = useState<{
    open: boolean
    user: User | null
    role: "user" | "admin" | "superadmin"
    submitting: boolean
  }>({
    open: false,
    user: null,
    role: "user",
    submitting: false,
  })

  // Transaction History Modal
  const [historyModal, setHistoryModal] = useState<{ open: boolean; user: User | null }>({
    open: false,
    user: null,
  })
  const [transactions, setTransactions] = useState<any[]>([])
  const [loadingTransactions, setLoadingTransactions] = useState(false)

  const fetchUsers = async (silent = true) => {
    if (!silent && users.length === 0) {
      setLoading(true)
    }
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" })
      const data = await res.json()
      const fetched = data.users || []
      setUsers(fetched)
      setAdminCache("users", fetched)
    } catch (error) {
      console.error("Failed to fetch users:", error)
      if (!silent && users.length === 0) {
        toast({ variant: "destructive", title: "Error", description: "Failed to load user accounts." })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers(true)
  }, [])

  const isModalOpen =
    confirmDialog.open ||
    balanceModal.open ||
    roleModal.open ||
    historyModal.open ||
    actionLoading !== null

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchUsers(silent)
    },
    {
      intervalMs: 20000,
      enabled: true,
      isPaused: isModalOpen,
    }
  )

  const fetchTransactions = async (userId: string) => {
    setLoadingTransactions(true)
    try {
      const res = await fetch(`/api/admin/users/${userId}/transactions`)
      const data = await res.json()
      setTransactions(data.transactions || [])
    } catch (error) {
      console.error("Failed to fetch transactions:", error)
    } finally {
      setLoadingTransactions(false)
    }
  }

  useEffect(() => {
    if (historyModal.user) {
      fetchTransactions(historyModal.user.id)
    } else {
      setTransactions([])
    }
  }, [historyModal.user])

  // Execute Status Actions (Ban / Unban / Suspend / Unsuspend)
  const handleStatusAction = async () => {
    if (!confirmDialog.user) return

    const { user, action } = confirmDialog
    setActionLoading(user.id)

    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          action,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        toast({ variant: "destructive", title: "Action Failed", description: data.error || "Failed to update user." })
        return
      }

      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== user.id) return u
          if (action === "ban") return { ...u, isBanned: true, isSuspended: false, status: "banned" }
          if (action === "unban") return { ...u, isBanned: false, status: "active" }
          if (action === "suspend") return { ...u, isSuspended: true, isBanned: false, status: "suspended" }
          if (action === "unsuspend") return { ...u, isSuspended: false, status: "active" }
          return u
        })
      )

      const actionText =
        action === "ban"
          ? "banned"
          : action === "unban"
          ? "unbanned"
          : action === "suspend"
          ? "suspended"
          : "unsuspended"

      toast({
        title: "User Updated",
        description: `${user.name || user.email} has been successfully ${actionText}.`,
      })
    } catch (error) {
      console.error("Status action error:", error)
      toast({ variant: "destructive", title: "Error", description: "Failed to communicate with server." })
    } finally {
      setActionLoading(null)
      setConfirmDialog({ open: false, user: null, action: "ban" })
    }
  }

  // Execute Balance Adjustment
  const handleBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!balanceModal.user) return

    const numAmount = parseFloat(balanceModal.amount)
    if (isNaN(numAmount) || numAmount < 0) {
      toast({ variant: "destructive", title: "Invalid Amount", description: "Please enter a valid positive number." })
      return
    }

    setBalanceModal((prev) => ({ ...prev, submitting: true }))

    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: balanceModal.user.id,
          action: "adjustBalance",
          type: balanceModal.type,
          amount: numAmount,
          note: balanceModal.note.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        toast({ variant: "destructive", title: "Adjustment Failed", description: data.error || "Failed to adjust balance." })
        return
      }

      if (data.user) {
        setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)))
      }

      toast({
        title: "Balance Adjusted",
        description: `Updated balance for ${balanceModal.user.name || balanceModal.user.email} successfully.`,
      })
      setBalanceModal({ open: false, user: null, type: "add", amount: "", note: "", submitting: false })
    } catch (error) {
      console.error("Balance adjustment error:", error)
      toast({ variant: "destructive", title: "Error", description: "Network error adjusting balance." })
    } finally {
      setBalanceModal((prev) => ({ ...prev, submitting: false }))
    }
  }

  // Execute Role Change
  const handleRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roleModal.user) return

    setRoleModal((prev) => ({ ...prev, submitting: true }))

    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: roleModal.user.id,
          action: "changeRole",
          role: roleModal.role,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        toast({ variant: "destructive", title: "Role Change Failed", description: data.error || "Failed to update role." })
        return
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === roleModal.user!.id ? { ...u, role: roleModal.role } : u))
      )

      toast({
        title: "Role Updated",
        description: `${roleModal.user.name || roleModal.user.email}'s role is now ${roleModal.role}.`,
      })
      setRoleModal({ open: false, user: null, role: "user", submitting: false })
    } catch (error) {
      console.error("Role update error:", error)
      toast({ variant: "destructive", title: "Error", description: "Network error updating role." })
    } finally {
      setRoleModal((prev) => ({ ...prev, submitting: false }))
    }
  }

  // Filtering
  const filteredUsers = users.filter((u) => {
    if (!u) return false
    const q = (search || "").toLowerCase().trim()
    const matchesSearch =
      !q ||
      Boolean(u.name && u.name.toLowerCase().includes(q)) ||
      Boolean(u.email && u.email.toLowerCase().includes(q)) ||
      Boolean(u.role && u.role.toLowerCase().includes(q))

    if (!matchesSearch) return false

    if (filterStatus === "active") return !u.isBanned && !u.isSuspended
    if (filterStatus === "suspended") return u.isSuspended && !u.isBanned
    if (filterStatus === "banned") return u.isBanned
    if (filterStatus === "admin") return u.role === "admin" || u.role === "superadmin"
    return true
  })

  // Quick stats
  const stats = {
    total: users.length,
    active: users.filter((u) => !u.isBanned && !u.isSuspended).length,
    suspended: users.filter((u) => u.isSuspended && !u.isBanned).length,
    banned: users.filter((u) => u.isBanned).length,
    admins: users.filter((u) => u.role === "admin" || u.role === "superadmin").length,
  }

  // Balance calculation preview
  const previewBalance = () => {
    if (!balanceModal.user) return 0
    const current = balanceModal.user.balance || 0
    const amt = parseFloat(balanceModal.amount) || 0
    if (balanceModal.type === "add") return current + amt
    if (balanceModal.type === "deduct") return Math.max(0, current - amt)
    if (balanceModal.type === "set") return amt
    return current
  }

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading accounts..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header with Title and Live Sync */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">User Accounts & Access Management</h2>
          <p className="text-xs text-muted-foreground">Monitor real-time user balances, roles, suspension statuses, and transaction histories</p>
        </div>
        <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
      </div>

      {/* 5-Card High-Level Overview */}
      <div className="grid gap-2.5 sm:gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <Card
          onClick={() => setFilterStatus("all")}
          className={`border-slate-200 dark:border-[#181D29] bg-white dark:bg-black cursor-pointer transition-all hover:border-[#245BDB]/50 ${
            filterStatus === "all" ? "ring-2 ring-[#245BDB]" : ""
          }`}
        >
          <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-blue-500/10 shrink-0">
              <Users className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold">{stats.total}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">Total Users</p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => setFilterStatus("active")}
          className={`border-slate-200 dark:border-[#181D29] bg-white dark:bg-black cursor-pointer transition-all hover:border-emerald-500/50 ${
            filterStatus === "active" ? "ring-2 ring-emerald-500" : ""
          }`}
        >
          <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-emerald-500/10 shrink-0">
              <UserCheck className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-500">{stats.active}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">Active</p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => setFilterStatus("suspended")}
          className={`border-slate-200 dark:border-[#181D29] bg-white dark:bg-black cursor-pointer transition-all hover:border-amber-500/50 ${
            filterStatus === "suspended" ? "ring-2 ring-amber-500" : ""
          }`}
        >
          <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-amber-500/10 shrink-0">
              <PauseCircle className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold text-amber-500">{stats.suspended}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">Suspended</p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => setFilterStatus("banned")}
          className={`border-slate-200 dark:border-[#181D29] bg-white dark:bg-black cursor-pointer transition-all hover:border-red-500/50 ${
            filterStatus === "banned" ? "ring-2 ring-red-500" : ""
          }`}
        >
          <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-red-500/10 shrink-0">
              <UserX className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold text-red-500">{stats.banned}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">Banned</p>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => setFilterStatus("admin")}
          className={`border-slate-200 dark:border-[#181D29] bg-white dark:bg-black cursor-pointer transition-all hover:border-purple-500/50 col-span-2 sm:col-span-1 ${
            filterStatus === "admin" ? "ring-2 ring-purple-500" : ""
          }`}
        >
          <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-purple-500/10 shrink-0">
              <Shield className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-extrabold text-purple-500">{stats.admins}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">Admins</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Container */}
      <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black shadow-sm">
        <CardHeader className="p-4 sm:p-6 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg font-bold">User Directory</CardTitle>
              <CardDescription className="text-xs">
                Manage accounts, grant administrative roles, suspend, ban, and adjust wallet balances.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-mono">
                {filteredUsers.length} {filteredUsers.length === 1 ? "user" : "users"}
              </Badge>
              {filterStatus !== "all" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilterStatus("all")}
                  className="h-7 text-xs text-muted-foreground hover:text-white"
                >
                  Reset filter
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-3 sm:p-6 pt-0">
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-10 text-xs sm:text-sm rounded-xl border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-[#0B0D11]"
              />
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-xs sm:text-sm">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="font-semibold">No users found</p>
              <p className="text-xs text-muted-foreground mt-1">Try adjusting your search query or status filter.</p>
            </div>
          ) : (
            <>
              {/* MOBILE VIEW (< md): Responsive Vertical Cards (NO Horizontal Scroll Needed) */}
              <div className="flex flex-col gap-3 md:hidden">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-[#181D29] bg-slate-50/60 dark:bg-[#0D0F14] space-y-3"
                  >
                    {/* Top Row: User info + Status & Role Badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-[#245BDB]/15 text-[#245BDB] font-extrabold text-sm flex items-center justify-center shrink-0 border border-[#245BDB]/30">
                          {(user.name || user.email || "U")[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {user.name || "No Name"}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {user.isBanned ? (
                          <Badge variant="destructive" className="text-[10px] py-0.5 px-2">
                            Banned
                          </Badge>
                        ) : user.isSuspended ? (
                          <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px] py-0.5 px-2">
                            Suspended
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-emerald-500 text-emerald-500 text-[10px] py-0.5 px-2">
                            Active
                          </Badge>
                        )}
                        <Badge
                          variant={user.role === "admin" || user.role === "superadmin" ? "default" : "secondary"}
                          className={`text-[9px] py-0 px-1.5 uppercase font-bold ${
                            user.role === "superadmin" ? "bg-purple-600 text-white" : ""
                          }`}
                        >
                          {user.role}
                        </Badge>
                      </div>
                    </div>

                    {/* Middle Row: Balance & Joined Date */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#12151C] border border-slate-200 dark:border-[#1A1F29] text-xs">
                      <div>
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block">
                          Wallet Balance
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          KES {user.balance.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider block">
                          Joined
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-zinc-400">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Action Grid: 100% Mobile Friendly (No Scrolling Required) */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {/* 1. Adjust Balance */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setBalanceModal({
                            open: true,
                            user,
                            type: "add",
                            amount: "",
                            note: "",
                            submitting: false,
                          })
                        }
                        className="h-8 text-xs font-semibold rounded-xl border-slate-200 dark:border-[#222733] hover:border-[#245BDB] justify-center gap-1.5"
                      >
                        <Wallet className="h-3.5 w-3.5 text-[#245BDB]" />
                        <span>Balance</span>
                      </Button>

                      {/* 2. Change Role */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRoleModal({
                            open: true,
                            user,
                            role: user.role,
                            submitting: false,
                          })
                        }
                        className="h-8 text-xs font-semibold rounded-xl border-slate-200 dark:border-[#222733] hover:border-purple-500 justify-center gap-1.5"
                      >
                        <Shield className="h-3.5 w-3.5 text-purple-500" />
                        <span>Role</span>
                      </Button>

                      {/* 3. Suspend / Unsuspend */}
                      {user.role !== "superadmin" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={actionLoading === user.id}
                          onClick={() =>
                            setConfirmDialog({
                              open: true,
                              user,
                              action: user.isSuspended ? "unsuspend" : "suspend",
                            })
                          }
                          className="h-8 text-xs font-semibold rounded-xl border-slate-200 dark:border-[#222733] hover:border-amber-500 justify-center gap-1.5"
                        >
                          {user.isSuspended ? (
                            <>
                              <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                              <span>Unsuspend</span>
                            </>
                          ) : (
                            <>
                              <PauseCircle className="h-3.5 w-3.5 text-amber-500" />
                              <span>Suspend</span>
                            </>
                          )}
                        </Button>
                      )}

                      {/* 4. Ban / Unban */}
                      {user.role !== "superadmin" && (
                        <Button
                          variant={user.isBanned ? "outline" : "destructive"}
                          size="sm"
                          disabled={actionLoading === user.id}
                          onClick={() =>
                            setConfirmDialog({
                              open: true,
                              user,
                              action: user.isBanned ? "unban" : "ban",
                            })
                          }
                          className="h-8 text-xs font-semibold rounded-xl justify-center gap-1.5"
                        >
                          {user.isBanned ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                              <span>Unban</span>
                            </>
                          ) : (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              <span>Ban</span>
                            </>
                          )}
                        </Button>
                      )}

                      {/* 5. View History */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setHistoryModal({ open: true, user })}
                        className="h-8 text-xs font-semibold rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white col-span-2 justify-center gap-1.5"
                      >
                        <History className="h-3.5 w-3.5 text-slate-400" />
                        <span>View Financial History</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* DESKTOP VIEW (>= md): Full Table */}
              <div className="hidden md:block rounded-xl border border-slate-200 dark:border-[#181D29] overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-200 dark:border-[#181D29] bg-slate-50/50 dark:bg-[#0B0D11]">
                      <TableHead className="font-bold text-xs">User</TableHead>
                      <TableHead className="font-bold text-xs">Role</TableHead>
                      <TableHead className="font-bold text-xs">Balance</TableHead>
                      <TableHead className="font-bold text-xs">Status</TableHead>
                      <TableHead className="font-bold text-xs">Joined</TableHead>
                      <TableHead className="text-right font-bold text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow
                        key={user.id}
                        className="hover:bg-slate-50 dark:hover:bg-[#0D0F14] transition-colors border-b border-slate-100 dark:border-[#181D29]"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-full bg-[#245BDB]/15 text-[#245BDB] font-bold text-xs flex items-center justify-center shrink-0 border border-[#245BDB]/20">
                              {(user.name || user.email || "U")[0].toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                                {user.name || "No Name"}
                              </p>
                              <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant={user.role === "admin" || user.role === "superadmin" ? "default" : "secondary"}
                            className={`text-[10px] py-0.5 px-2 font-bold uppercase ${
                              user.role === "superadmin" ? "bg-purple-600 text-white" : ""
                            }`}
                          >
                            {user.role}
                          </Badge>
                        </TableCell>

                        <TableCell className="font-extrabold text-xs">
                          KES {user.balance.toLocaleString()}
                        </TableCell>

                        <TableCell>
                          {user.isBanned ? (
                            <Badge variant="destructive" className="text-[10px] py-0.5 px-2">
                              Banned
                            </Badge>
                          ) : user.isSuspended ? (
                            <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px] py-0.5 px-2">
                              Suspended
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-emerald-500 text-emerald-500 text-[10px] py-0.5 px-2">
                              Active
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {/* Adjust Balance */}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Adjust Wallet Balance"
                              onClick={() =>
                                setBalanceModal({
                                  open: true,
                                  user,
                                  type: "add",
                                  amount: "",
                                  note: "",
                                  submitting: false,
                                })
                              }
                              className="h-7 text-xs font-semibold px-2 rounded-lg border-slate-200 dark:border-[#222733] hover:border-[#245BDB]"
                            >
                              <Wallet className="h-3.5 w-3.5 text-[#245BDB] mr-1" />
                              <span>KES</span>
                            </Button>

                            {/* Change Role */}
                            <Button
                              variant="outline"
                              size="sm"
                              title="Change User Role"
                              onClick={() =>
                                setRoleModal({
                                  open: true,
                                  user,
                                  role: user.role,
                                  submitting: false,
                                })
                              }
                              className="h-7 text-xs font-semibold px-2 rounded-lg border-slate-200 dark:border-[#222733] hover:border-purple-500"
                            >
                              <Shield className="h-3.5 w-3.5 text-purple-500 mr-1" />
                              <span>Role</span>
                            </Button>

                            {/* Suspend / Unsuspend */}
                            {user.role !== "superadmin" && (
                              <Button
                                variant="outline"
                                size="sm"
                                title={user.isSuspended ? "Unsuspend Account" : "Suspend Account"}
                                disabled={actionLoading === user.id}
                                onClick={() =>
                                  setConfirmDialog({
                                    open: true,
                                    user,
                                    action: user.isSuspended ? "unsuspend" : "suspend",
                                  })
                                }
                                className="h-7 text-xs font-semibold px-2 rounded-lg border-slate-200 dark:border-[#222733] hover:border-amber-500"
                              >
                                {user.isSuspended ? (
                                  <>
                                    <PlayCircle className="h-3.5 w-3.5 text-emerald-500 mr-1" />
                                    <span>Unsuspend</span>
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="h-3.5 w-3.5 text-amber-500 mr-1" />
                                    <span>Suspend</span>
                                  </>
                                )}
                              </Button>
                            )}

                            {/* Ban / Unban */}
                            {user.role !== "superadmin" && (
                              <Button
                                variant={user.isBanned ? "outline" : "destructive"}
                                size="sm"
                                title={user.isBanned ? "Unban Account" : "Ban Account"}
                                disabled={actionLoading === user.id}
                                onClick={() =>
                                  setConfirmDialog({
                                    open: true,
                                    user,
                                    action: user.isBanned ? "unban" : "ban",
                                  })
                                }
                                className="h-7 text-xs font-semibold px-2 rounded-lg"
                              >
                                {user.isBanned ? (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5 text-emerald-500 mr-1" />
                                    <span>Unban</span>
                                  </>
                                ) : (
                                  <>
                                    <UserX className="h-3.5 w-3.5 mr-1" />
                                    <span>Ban</span>
                                  </>
                                )}
                              </Button>
                            )}

                            {/* History Modal Trigger */}
                            <Button
                              variant="ghost"
                              size="sm"
                              title="View Transaction History"
                              onClick={() => setHistoryModal({ open: true, user })}
                              className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-white"
                            >
                              <History className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ADJUST BALANCE MODAL */}
      <Dialog
        open={balanceModal.open}
        onOpenChange={(open) => setBalanceModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="w-full sm:max-w-lg md:max-w-xl p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Wallet className="h-5 w-5 text-[#245BDB]" />
              Adjust User Balance
            </DialogTitle>
            <DialogDescription className="text-xs">
              Credit, debit, or set the exact wallet balance for{" "}
              <strong>{balanceModal.user?.name || balanceModal.user?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBalanceSubmit} className="space-y-4 pt-2">
            {/* User overview info */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1A1F29] flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Current Balance</span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  KES {(balanceModal.user?.balance || 0).toLocaleString()}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Resulting Balance</span>
                <span className="text-sm font-extrabold text-emerald-500">
                  KES {previewBalance().toLocaleString()}
                </span>
              </div>
            </div>

            {/* Action Type Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Adjustment Type</Label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant={balanceModal.type === "add" ? "default" : "outline"}
                  onClick={() => setBalanceModal((prev) => ({ ...prev, type: "add" }))}
                  className="h-9 text-xs font-bold gap-1 rounded-xl"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add (+)</span>
                </Button>
                <Button
                  type="button"
                  variant={balanceModal.type === "deduct" ? "default" : "outline"}
                  onClick={() => setBalanceModal((prev) => ({ ...prev, type: "deduct" }))}
                  className="h-9 text-xs font-bold gap-1 rounded-xl"
                >
                  <Minus className="h-3.5 w-3.5" />
                  <span>Deduct (-)</span>
                </Button>
                <Button
                  type="button"
                  variant={balanceModal.type === "set" ? "default" : "outline"}
                  onClick={() => setBalanceModal((prev) => ({ ...prev, type: "set" }))}
                  className="h-9 text-xs font-bold gap-1 rounded-xl"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Set Exact</span>
                </Button>
              </div>
            </div>

            {/* Amount input */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">
                {balanceModal.type === "set" ? "New Total Balance (KES)" : "Amount (KES)"}
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                required
                placeholder="e.g. 500"
                value={balanceModal.amount}
                onChange={(e) => setBalanceModal((prev) => ({ ...prev, amount: e.target.value }))}
                className="h-10 text-sm font-bold rounded-xl border-slate-200 dark:border-[#1E2430]"
              />
            </div>

            {/* Reason / Note input */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Audit Note / Reason (Optional)</Label>
              <Input
                type="text"
                placeholder="e.g. Manual top-up, refund for order, bonus credit"
                value={balanceModal.note}
                onChange={(e) => setBalanceModal((prev) => ({ ...prev, note: e.target.value }))}
                className="h-9 text-xs rounded-xl border-slate-200 dark:border-[#1E2430]"
              />
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBalanceModal((prev) => ({ ...prev, open: false }))}
                className="h-9 text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={balanceModal.submitting}
                className="h-9 text-xs font-bold rounded-xl bg-[#245BDB] hover:bg-[#1D4BB8] text-white gap-1.5"
              >
                {balanceModal.submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Save Balance Adjustment</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CHANGE ROLE MODAL */}
      <Dialog
        open={roleModal.open}
        onOpenChange={(open) => setRoleModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="w-full sm:max-w-lg md:max-w-xl p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Shield className="h-5 w-5 text-purple-500" />
              Change User Role
            </DialogTitle>
            <DialogDescription className="text-xs">
              Assign permissions for <strong>{roleModal.user?.name || roleModal.user?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRoleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Select Role</Label>
              <Select
                value={roleModal.role}
                onValueChange={(val: any) => setRoleModal((prev) => ({ ...prev, role: val }))}
              >
                <SelectTrigger className="h-10 text-xs sm:text-sm rounded-xl border-slate-200 dark:border-[#1E2430]">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200 dark:border-[#1E2430]">
                  <SelectItem value="user" className="text-xs">
                    <span className="font-bold">user</span> — Standard Customer (buy proxies, tickets, wallet)
                  </SelectItem>
                  <SelectItem value="admin" className="text-xs">
                    <span className="font-bold">admin</span> — Full Admin Access (orders, inventory, pricing, users)
                  </SelectItem>
                  <SelectItem value="superadmin" className="text-xs">
                    <span className="font-bold">superadmin</span> — Platform Owner (full unrestricted access)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0D1017] border border-slate-200 dark:border-[#1A1F29] text-[11px] text-muted-foreground">
              {roleModal.role === "admin" && (
                <p>
                  Granting <strong>admin</strong> role allows this user to view financials, adjust pricing, allocate proxies, manage tickets, and configure platform settings.
                </p>
              )}
              {roleModal.role === "superadmin" && (
                <p className="text-amber-500">
                  <strong>Warning:</strong> Superadmins possess irreversible root control and cannot be banned or suspended by standard admins.
                </p>
              )}
              {roleModal.role === "user" && (
                <p>
                  Standard customer workspace without access to administrative controls or financial management.
                </p>
              )}
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleModal((prev) => ({ ...prev, open: false }))}
                className="h-9 text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={roleModal.submitting}
                className="h-9 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
              >
                {roleModal.submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Update Role</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CONFIRM STATUS ACTION DIALOG (Suspend / Unsuspend / Ban / Unban) */}
      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
      >
        <AlertDialogContent className="rounded-2xl border-slate-200 dark:border-[#1E2430]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirmDialog.action === "ban" && <UserX className="h-5 w-5 text-red-500" />}
              {confirmDialog.action === "unban" && <UserCheck className="h-5 w-5 text-emerald-500" />}
              {confirmDialog.action === "suspend" && <PauseCircle className="h-5 w-5 text-amber-500" />}
              {confirmDialog.action === "unsuspend" && <PlayCircle className="h-5 w-5 text-emerald-500" />}
              {confirmDialog.action === "ban"
                ? "Ban User Account"
                : confirmDialog.action === "unban"
                ? "Unban User Account"
                : confirmDialog.action === "suspend"
                ? "Suspend User Account"
                : "Unsuspend User Account"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              {confirmDialog.action === "ban" &&
                `Are you sure you want to BAN ${confirmDialog.user?.name || confirmDialog.user?.email}? All active sessions will be terminated immediately, and they will be permanently prevented from logging in.`}
              {confirmDialog.action === "unban" &&
                `Are you sure you want to UNBAN ${confirmDialog.user?.name || confirmDialog.user?.email}? Their account status will return to Active and they will be able to log in again.`}
              {confirmDialog.action === "suspend" &&
                `Are you sure you want to SUSPEND ${confirmDialog.user?.name || confirmDialog.user?.email}? Their active login sessions will be revoked and they will be prevented from accessing the platform until you unsuspend them.`}
              {confirmDialog.action === "unsuspend" &&
                `Are you sure you want to UNSUSPEND ${confirmDialog.user?.name || confirmDialog.user?.email}? Their account will be restored to Active status immediately.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleStatusAction}
              className={`rounded-xl text-xs font-bold ${
                confirmDialog.action === "ban"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : confirmDialog.action === "suspend"
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              Confirm{" "}
              {confirmDialog.action.charAt(0).toUpperCase() + confirmDialog.action.slice(1)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* TRANSACTION HISTORY MODAL */}
      <Dialog
        open={historyModal.open}
        onOpenChange={(open) => setHistoryModal({ ...historyModal, open })}
      >
        <DialogContent className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-2xl bg-white dark:bg-[#0B0D14] border border-slate-200 dark:border-[#1F2433] shadow-2xl">
          <DialogHeader className="p-5 sm:p-6 pb-2 border-b border-slate-100 dark:border-[#181D29]">
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <History className="h-5 w-5 text-[#245BDB]" />
              Financial &amp; Audit History
            </DialogTitle>
            <DialogDescription className="text-xs">
              Showing complete transaction and balance audit history for{" "}
              <strong>{historyModal.user?.name || historyModal.user?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {loadingTransactions ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-xs text-muted-foreground animate-pulse">Loading financial records...</p>
              </div>
            ) : transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
                <div className="h-12 w-12 rounded-full bg-muted/40 flex items-center justify-center mb-2">
                  <ArrowUpRight className="h-6 w-6 text-muted-foreground opacity-30" />
                </div>
                <p className="font-bold text-sm">No transactions found</p>
                <p className="text-xs text-muted-foreground">
                  This user has not made any purchases, top-ups, or balance adjustments yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-[#1A1F29] bg-slate-50/50 dark:bg-[#0D1017] hover:border-[#245BDB]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                          t.isNegative
                            ? "bg-red-500/10 text-red-500"
                            : "bg-emerald-500/10 text-emerald-500"
                        }`}
                      >
                        {t.isNegative ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {t.description}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
                          <span>
                            {new Date(t.date).toLocaleDateString()} at{" "}
                            {new Date(t.date).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {t.mpesaCode && (
                            <>
                              <span>•</span>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-mono py-0 h-4 border-primary/20 bg-primary/5"
                              >
                                {t.mpesaCode}
                              </Badge>
                            </>
                          )}
                          <Badge variant="secondary" className="text-[9px] py-0 h-4 uppercase font-bold">
                            {t.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <p
                        className={`text-sm font-extrabold tracking-tight ${
                          t.isNegative ? "text-red-500" : "text-emerald-500"
                        }`}
                      >
                        {t.isNegative ? "-" : "+"} KES {t.amount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
