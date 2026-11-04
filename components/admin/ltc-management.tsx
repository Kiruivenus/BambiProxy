"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Loader2, CheckCircle2, XCircle, Coins, ExternalLink, RefreshCw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

interface LtcItem {
  id: string
  userId: string
  userEmail: string
  amountLtc: number
  amountUsd: number
  amountKes: number
  receivingAddress: string
  customerTxId: string
  status: "pending_verification" | "approved" | "rejected"
  adminNotes?: string
  verifiedAt?: string
  createdAt: string
}

export function LtcManagement() {
  const { toast } = useToast()
  const [payments, setPayments] = useState<LtcItem[]>(() => getAdminCache("ltc_payments", []))
  const [loading, setLoading] = useState<boolean>(() => !hasAdminCache("ltc_payments"))
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [notesMap, setNotesMap] = useState<Record<string, string>>({})

  const fetchPayments = async (silent = true) => {
    if (!silent && payments.length === 0) {
      setLoading(true)
    }
    try {
      const res = await fetch("/api/admin/ltc", { cache: "no-store" })
      const data = await res.json()
      if (data.success) {
        const fetched = data.payments || []
        setPayments(fetched)
        setAdminCache("ltc_payments", fetched)
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("ltc-updated"))
        }
      }
    } catch (err) {
      console.error("Failed to fetch LTC payments:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPayments(true)
  }, [])

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchPayments(silent)
    },
    {
      intervalMs: 15000,
      enabled: true,
      isPaused: processingId !== null,
    }
  )

  const handleReview = async (paymentId: string, action: "approve" | "reject") => {
    setProcessingId(paymentId)
    try {
      const res = await fetch("/api/admin/ltc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId,
          action,
          adminNotes: notesMap[paymentId] || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ variant: "destructive", title: "Error", description: data.error || "Action failed" })
      } else {
        toast({
          title: action === "approve" ? "LTC Deposit Approved" : "LTC Deposit Rejected",
          description:
            action === "approve"
              ? "Customer wallet has been credited automatically."
              : "Submission marked as rejected.",
        })
        await fetchPayments(true)
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Network error" })
    } finally {
      setProcessingId(null)
    }
  }

  const pendingCount = payments.filter((p) => p.status === "pending_verification").length

  return (
    <Card className="bg-white dark:bg-black border-slate-200 dark:border-[#181D29] rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-[#181D29]">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Coins className="h-5 w-5 text-amber-400" />
            <span>Litecoin (LTC) Payment Verification</span>
            {pendingCount > 0 && (
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">{pendingCount} Pending</Badge>
            )}
          </CardTitle>
          <CardDescription className="text-xs mt-1">
            Verify Litecoin blockchain transaction hashes before crediting customer wallets.
          </CardDescription>
        </div>
        <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
      </CardHeader>
      <CardContent className="p-0 sm:p-6">
        {loading && payments.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <PageLoader message="Loading LTC transactions..." size="md" variant="brand" className="min-h-0 py-0" />
          </div>
        ) : payments.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-14">No Litecoin payment submissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Blockchain TxID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes / Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">{p.userEmail}</div>
                      <div className="text-[11px] text-slate-400">{new Date(p.createdAt).toLocaleString()}</div>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      <div className="font-extrabold text-emerald-500">KES {p.amountKes.toLocaleString()}</div>
                      <div className="text-[11px] text-slate-400">
                        ~${p.amountUsd} {p.amountLtc > 0 ? `(${p.amountLtc} LTC)` : ""}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs max-w-[220px]">
                      <div className="truncate" title={p.customerTxId}>
                        {p.customerTxId}
                      </div>
                      <a
                        href={`https://blockchair.com/litecoin/transaction/${encodeURIComponent(p.customerTxId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#3B82F6] hover:underline mt-0.5"
                      >
                        <span>Inspect on Explorer</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </TableCell>
                    <TableCell>
                      {p.status === "pending_verification" ? (
                        <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30">Pending</Badge>
                      ) : p.status === "approved" ? (
                        <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">Approved</Badge>
                      ) : (
                        <Badge variant="destructive">Rejected</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {p.status === "pending_verification" ? (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 min-w-[260px]">
                          <Input
                            placeholder="Optional admin note..."
                            value={notesMap[p.id] || ""}
                            onChange={(e) => setNotesMap((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="h-8 text-xs w-40"
                          />
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              disabled={processingId === p.id}
                              onClick={() => handleReview(p.id, "approve")}
                              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1"
                            >
                              {processingId === p.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={processingId === p.id}
                              onClick={() => handleReview(p.id, "reject")}
                              className="h-8 text-xs font-bold gap-1"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{p.adminNotes || "—"}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

