"use client"

import { useState, useEffect } from "react"
import { TopUpForm } from "@/components/topup-form"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Wallet, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Loader2, 
  Receipt, 
  Search,
} from "lucide-react"

interface WalletOverview {
  balance: number
  totalDeposits: number
  successfulDepositsCount: number
  pendingTransactionsCount: number
}

interface Transaction {
  id: string
  reference: string
  amount: number
  currency: string
  provider: string
  status: string
  paymentMethod: string
  receiptNumber: string
  resultDescription: string
  type: string
  createdAt: string
}

export function WalletHub({ currentBalance }: { currentBalance: number }) {
  const [overview, setOverview] = useState<WalletOverview>({
    balance: currentBalance,
    totalDeposits: 0,
    successfulDepositsCount: 0,
    pendingTransactionsCount: 0,
  })
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loadingOverview, setLoadingOverview] = useState(true)
  const [loadingTransactions, setLoadingTransactions] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    fetchOverview()
    fetchTransactions()
  }, [])

  const fetchOverview = async () => {
    try {
      const res = await fetch("/api/user/wallet-overview")
      const data = await res.json()
      if (data.success) {
        setOverview({
          balance: data.balance ?? currentBalance,
          totalDeposits: data.totalDeposits ?? 0,
          successfulDepositsCount: data.successfulDepositsCount ?? 0,
          pendingTransactionsCount: data.pendingTransactionsCount ?? 0,
        })
      }
    } catch (error) {
      console.error("Failed to fetch wallet overview:", error)
    } finally {
      setLoadingOverview(false)
    }
  }

  const fetchTransactions = async () => {
    try {
      const res = await fetch("/api/user/transactions")
      const data = await res.json()
      if (data.success) {
        setTransactions(data.transactions)
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error)
    } finally {
      setLoadingTransactions(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const norm = status.toUpperCase()
    switch (norm) {
      case "SUCCESS":
      case "COMPLETED":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/25">
            Success
          </span>
        )
      case "PENDING":
      case "PROCESSING":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] border border-amber-500/25 animate-pulse">
            Pending
          </span>
        )
      case "FAILED":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25">
            Failed
          </span>
        )
      case "CANCELLED":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-[#1E2129] dark:text-[#9CA3AF] dark:border-[#2D313C]">
            Cancelled
          </span>
        )
      case "EXPIRED":
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-[#1E2129] dark:text-[#9CA3AF] dark:border-[#2D313C] capitalize">
            {status.toLowerCase()}
          </span>
        )
    }
  }

  const filteredTransactions = transactions.filter(t => 
    t.reference.toLowerCase().includes(search.toLowerCase()) ||
    (t.receiptNumber && t.receiptNumber.toLowerCase().includes(search.toLowerCase())) ||
    t.type.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      {/* Wallet Overview KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Card 1: Balance */}
        <div className="bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] p-3.5 sm:p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Available Balance
            </span>
            <div className="h-7 w-7 rounded-lg bg-[#2E90FA]/10 text-[#2E90FA] flex items-center justify-center">
              <Wallet className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {loadingOverview ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                `KES ${(overview.balance || 0).toLocaleString()}`
              )}
            </h3>
          </div>
        </div>

        {/* Card 2: Total Deposits */}
        <div className="bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] p-3.5 sm:p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Total Deposits
            </span>
            <div className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {loadingOverview ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                `KES ${(overview.totalDeposits || 0).toLocaleString()}`
              )}
            </h3>
          </div>
        </div>

        {/* Card 3: Successful Deposits Count */}
        <div className="bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] p-3.5 sm:p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Successful Deposits
            </span>
            <div className="h-7 w-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {loadingOverview ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                overview.successfulDepositsCount
              )}
            </h3>
          </div>
        </div>

        {/* Card 4: Pending Transactions */}
        <div className="bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] p-3.5 sm:p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase tracking-wider">
              Pending Operations
            </span>
            <div className="h-7 w-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-[#FBBF24] flex items-center justify-center">
              <Clock className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {loadingOverview ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                overview.pendingTransactionsCount
              )}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Core View Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left Form Panel */}
        <div className="lg:col-span-1">
          <TopUpForm currentBalance={overview.balance} />
        </div>

        {/* Right Audit Ledger History List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Transaction History</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2]">Payment audit ledger records</p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-8 sm:h-8.5 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-[#262934] bg-slate-50/50 dark:bg-[#111318] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            {loadingTransactions ? (
              <div className="flex items-center justify-center py-12">
                <PageLoader message="Loading transactions..." size="sm" variant="brand" className="min-h-0 py-0" />
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-200 dark:border-[#272A34] bg-slate-50/50 dark:bg-[#181A20] rounded-xl p-6 space-y-1.5">
                <Receipt className="h-7 w-7 text-slate-400 mx-auto mb-1" />
                <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">No transactions recorded</h4>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5 max-w-xs mx-auto">
                  Your payment audit history will appear here once you initiate a deposit.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#262934]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-200 dark:border-[#262934] bg-slate-50/60 dark:bg-[#181A20] hover:bg-transparent">
                      <TableHead className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase py-3 pl-4">Ref / Date</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase py-3">Type</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase py-3">Amount</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase py-3">Receipt / Mode</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 dark:text-[#8E95A2] uppercase py-3 pr-4 text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((tx) => {
                      const date = new Date(tx.createdAt)
                      const formattedDate = date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                      })
                      
                      return (
                        <TableRow 
                          key={tx.id}
                          className="hover:bg-slate-50 dark:hover:bg-[#181A20] transition-colors border-b border-slate-200 dark:border-[#22252C] last:border-0"
                        >
                          <TableCell className="py-3 pl-4">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                              {tx.reference}
                            </p>
                            <span className="text-[10px] text-slate-400 font-medium leading-none mt-0.5 block">
                              {formattedDate}
                            </span>
                          </TableCell>
                          <TableCell className="py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold capitalize ${
                              tx.type === "deposit" 
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80]" 
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                            }`}>
                              {tx.type}
                            </span>
                          </TableCell>
                          <TableCell className="py-3 text-xs font-extrabold text-slate-900 dark:text-white">
                            {tx.currency} {tx.amount.toLocaleString()}
                          </TableCell>
                          <TableCell className="py-3">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                              {tx.receiptNumber || <span className="text-slate-400 font-bold">—</span>}
                            </p>
                            <span className="text-[10px] text-slate-400 font-medium leading-none uppercase mt-0.5 block">
                              {tx.paymentMethod}
                            </span>
                          </TableCell>
                          <TableCell className="py-3 pr-4 text-right">
                            {getStatusBadge(tx.status)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
