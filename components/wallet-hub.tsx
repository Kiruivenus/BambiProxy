"use client"

import { useState, useEffect, useMemo } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { RechargeModal } from "@/components/recharge-modal"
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
  PlusCircle,
  RotateCw,
  Copy,
  Check,
  Eye,
  X,
  ExternalLink,
  Smartphone,
  Coins,
  ShieldCheck,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react"

interface WalletOverview {
  balance: number
  totalDeposits: number
  successfulDepositsCount: number
  pendingTransactionsCount: number
}

interface TransactionItem {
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
  processedAt?: string | null
  amountUsdt?: number
  amountLtc?: number
}

interface LtcPaymentRecord {
  id: string
  amountLtc: number
  amountUsd: number
  amountKes: number
  customerTxId: string
  status: string
  adminNotes?: string
  createdAt: string
}

type TabType = "manage" | "deposit-record" | "transaction-record"
type TimeFilter = "all" | "7d" | "30d" | "90d"

export function WalletHub({ currentBalance }: { currentBalance: number }) {
  const searchParams = useSearchParams()
  const router = useRouter()

  // Read initial tab from URL query (?tab=deposit-record etc.)
  const tabParam = searchParams?.get("tab")
  const initialTab: TabType = 
    tabParam === "deposit-record" 
      ? "deposit-record" 
      : tabParam === "transaction-record" 
        ? "transaction-record" 
        : "manage"

  const [activeTab, setActiveTab] = useState<TabType>(initialTab)

  // Wallet data state
  const [overview, setOverview] = useState<WalletOverview>({
    balance: currentBalance,
    totalDeposits: 0,
    successfulDepositsCount: 0,
    pendingTransactionsCount: 0,
  })
  const [transactions, setTransactions] = useState<TransactionItem[]>([])
  const [ltcPayments, setLtcPayments] = useState<LtcPaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all")
  const [methodFilter, setMethodFilter] = useState<string>("all")

  // Modals state
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false)
  const [initialRechargeMethod, setInitialRechargeMethod] = useState<"mpesa" | "ltc">("mpesa")
  const [selectedTxDetail, setSelectedTxDetail] = useState<TransactionItem | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Sync tab with URL
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab)
    const url = new URL(window.location.href)
    if (tab === "manage") {
      url.searchParams.delete("tab")
    } else {
      url.searchParams.set("tab", tab)
    }
    window.history.pushState({}, "", url.toString())
  }

  // Load all wallet data
  const fetchData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      const [overviewRes, txRes, ltcRes] = await Promise.all([
        fetch("/api/user/wallet-overview", { cache: "no-store" }),
        fetch("/api/user/transactions", { cache: "no-store" }),
        fetch("/api/ltc/submit", { cache: "no-store" }),
      ])

      const [overviewData, txData, ltcData] = await Promise.all([
        overviewRes.json(),
        txRes.json(),
        ltcRes.json(),
      ])

      if (overviewData.success) {
        setOverview({
          balance: overviewData.balance ?? currentBalance,
          totalDeposits: overviewData.totalDeposits ?? 0,
          successfulDepositsCount: overviewData.successfulDepositsCount ?? 0,
          pendingTransactionsCount: overviewData.pendingTransactionsCount ?? 0,
        })
      }

      if (txData.success && Array.isArray(txData.transactions)) {
        setTransactions(txData.transactions)
      }

      if (ltcData.success && Array.isArray(ltcData.payments)) {
        setLtcPayments(ltcData.payments)
      }
    } catch (err) {
      console.error("Failed to load wallet records:", err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Combined Deposits List (combines PalPluss STK deposits + submitted LTC payments)
  const allDepositRecords = useMemo(() => {
    const list: TransactionItem[] = []

    // 1. Transactions with type === "deposit"
    transactions
      .filter((t) => t.type === "deposit")
      .forEach((t) => {
        list.push(t)
      })

    // 2. LTC payments that might not be in transactions yet or are pending verification
    ltcPayments.forEach((ltc) => {
      const alreadyIncluded = list.some(
        (t) => t.receiptNumber === ltc.customerTxId || t.reference.includes(ltc.id)
      )
      if (!alreadyIncluded) {
        list.push({
          id: ltc.id,
          reference: `LTC-${ltc.id.slice(-8).toUpperCase()}`,
          amount: ltc.amountKes,
          currency: "KES",
          provider: "litecoin",
          status: ltc.status === "approved" ? "SUCCESS" : ltc.status === "rejected" ? "FAILED" : "PENDING",
          paymentMethod: "ltc",
          receiptNumber: ltc.customerTxId,
          resultDescription: ltc.adminNotes || "Litecoin Blockchain Deposit",
          type: "deposit",
          createdAt: ltc.createdAt,
          amountUsdt: ltc.amountUsd,
          amountLtc: ltc.amountLtc,
        })
      }
    })

    // Sort newest first
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [transactions, ltcPayments])

  // Filter helper for dates
  const isWithinTimeRange = (dateString: string, range: TimeFilter) => {
    if (range === "all") return true
    const itemDate = new Date(dateString).getTime()
    const now = Date.now()
    const days = range === "7d" ? 7 : range === "30d" ? 30 : 90
    return now - itemDate <= days * 24 * 60 * 60 * 1000
  }

  // Filtered Deposits for Tab 2
  const filteredDeposits = useMemo(() => {
    return allDepositRecords.filter((d) => {
      // Time filter
      if (!isWithinTimeRange(d.createdAt, timeFilter)) return false

      // Method filter
      if (methodFilter !== "all") {
        if (methodFilter === "mpesa" && d.paymentMethod.toLowerCase() !== "mpesa") return false
        if (methodFilter === "ltc" && d.paymentMethod.toLowerCase() !== "ltc") return false
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchRef = d.reference.toLowerCase().includes(q)
        const matchReceipt = (d.receiptNumber || "").toLowerCase().includes(q)
        const matchId = d.id.toLowerCase().includes(q)
        return matchRef || matchReceipt || matchId
      }

      return true
    })
  }, [allDepositRecords, timeFilter, methodFilter, searchQuery])

  // Filtered Transactions for Tab 3 (All activities: deposits, proxy buys, email buys, refunds)
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (!isWithinTimeRange(t.createdAt, timeFilter)) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchRef = t.reference.toLowerCase().includes(q)
        const matchReceipt = (t.receiptNumber || "").toLowerCase().includes(q)
        const matchId = t.id.toLowerCase().includes(q)
        const matchType = t.type.toLowerCase().includes(q)
        return matchRef || matchReceipt || matchId || matchType
      }

      return true
    })
  }, [transactions, timeFilter, searchQuery])

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const openRecharge = (method: "mpesa" | "ltc" = "mpesa") => {
    setInitialRechargeMethod(method)
    setRechargeModalOpen(true)
  }

  const getStatusBadge = (status: string) => {
    const s = (status || "").toUpperCase()
    if (s === "SUCCESS" || s === "COMPLETED" || s === "APPROVED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/30">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Success</span>
        </span>
      )
    }
    if (s === "PENDING" || s === "PROCESSING" || s === "PENDING_VERIFICATION") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] border border-amber-500/30 animate-pulse">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span>Pending</span>
        </span>
      )
    }
    if (s === "FAILED" || s === "REJECTED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          <span>Failed</span>
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-black dark:text-[#9CA3AF] dark:border-zinc-800 capitalize">
        {status.toLowerCase()}
      </span>
    )
  }

  const getPaymentMethodBadge = (method: string) => {
    const m = (method || "").toLowerCase()
    if (m === "mpesa") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/25">
          <Smartphone className="h-3 w-3" />
          <span>M-Pesa STK</span>
        </span>
      )
    }
    if (m === "ltc" || m === "litecoin" || m === "crypto") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-[#FBBF24] border border-amber-500/25">
          <Coins className="h-3 w-3" />
          <span>Litecoin (LTC)</span>
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 uppercase">
        {method}
      </span>
    )
  }

  const formatPackageName = (item: TransactionItem) => {
    if (item.type === "deposit") {
      return item.paymentMethod === "ltc" ? "Crypto USDT/LTC Recharge" : "M-Pesa Wallet Recharge"
    }
    if (item.type === "proxy") {
      return "Proxy Endpoints Order"
    }
    if (item.type === "email") {
      return "Business Email Accounts"
    }
    return item.resultDescription || "Wallet Activity"
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. THREE 9PROXY-STYLE TABS HEADER (MANAGE, DEPOSIT RECORD, TRANSACTION RECORD) */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800 pb-0 overflow-x-auto no-scrollbar">
        {/* Tab 1: Manage */}
        <button
          type="button"
          onClick={() => handleTabChange("manage")}
          className={`pb-3.5 px-2 text-sm sm:text-base font-bold transition-all relative shrink-0 cursor-pointer ${
            activeTab === "manage"
              ? "text-slate-900 dark:text-white"
              : "text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          <span>Manage</span>
          {activeTab === "manage" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#245BDB] dark:bg-[#0A84FF] rounded-full" />
          )}
        </button>

        {/* Tab 2: Deposit Record */}
        <button
          type="button"
          onClick={() => handleTabChange("deposit-record")}
          className={`pb-3.5 px-2 text-sm sm:text-base font-bold transition-all relative shrink-0 cursor-pointer ${
            activeTab === "deposit-record"
              ? "text-slate-900 dark:text-white"
              : "text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          <span>Deposit Record</span>
          {activeTab === "deposit-record" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#245BDB] dark:bg-[#0A84FF] rounded-full" />
          )}
        </button>

        {/* Tab 3: Transaction Record */}
        <button
          type="button"
          onClick={() => handleTabChange("transaction-record")}
          className={`pb-3.5 px-2 text-sm sm:text-base font-bold transition-all relative shrink-0 cursor-pointer ${
            activeTab === "transaction-record"
              ? "text-slate-900 dark:text-white"
              : "text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          <span>Transaction Record</span>
          {activeTab === "transaction-record" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#245BDB] dark:bg-[#0A84FF] rounded-full" />
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: MANAGE VIEW                                                        */}
      {/* ========================================================================= */}
      {activeTab === "manage" && (
        <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
          {/* Hero Available Balance Card with Prominent Recharge Trigger */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <span className="text-[11px] sm:text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider block">
                Current Available Balance
              </span>
              <div className="flex items-baseline gap-3 flex-wrap">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  KES {(overview.balance || 0).toLocaleString()}
                </h2>
                <span className="text-xs sm:text-sm font-semibold text-slate-400 dark:text-zinc-500">
                  ≈ ${(overview.balance / 130).toFixed(2)} USD
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md pt-0.5">
                Funds are immediately deducted when purchasing proxies or emails. Top up any time via automated M-Pesa or Cryptocurrency.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => openRecharge("mpesa")}
                className="h-11 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Recharge / Deposit</span>
              </button>

              <Link
                href="/buy"
                className="h-11 px-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-800 dark:text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 select-none"
              >
                <ShoppingBag className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6]" />
                <span>Buy Proxies</span>
              </Link>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {/* KPI 1 */}
            <div className="bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">
                  Wallet Balance
                </span>
                <div className="h-7 w-7 rounded-lg bg-[#2E90FA]/10 text-[#2E90FA] flex items-center justify-center">
                  <Wallet className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                KES {(overview.balance || 0).toLocaleString()}
              </h3>
            </div>

            {/* KPI 2 */}
            <div className="bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">
                  Total Deposited
                </span>
                <div className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] flex items-center justify-center">
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                KES {(overview.totalDeposits || 0).toLocaleString()}
              </h3>
            </div>

            {/* KPI 3 */}
            <div className="bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">
                  Completed Deposits
                </span>
                <div className="h-7 w-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {overview.successfulDepositsCount}
              </h3>
            </div>

            {/* KPI 4 */}
            <div className="bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 p-4 rounded-xl flex flex-col justify-between h-24 sm:h-26">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">
                  Pending Operations
                </span>
                <div className="h-7 w-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-[#FBBF24] flex items-center justify-center">
                  <Clock className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {overview.pendingTransactionsCount}
              </h3>
            </div>
          </div>

          {/* Quick Shortcuts & Recent Ledger Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {/* Left Box: Recent Deposits Preview */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Recent Deposits</h3>
                    <p className="text-[11px] text-slate-400">Latest wallet top-ups</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange("deposit-record")}
                    className="text-xs font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>View All</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>

                {allDepositRecords.slice(0, 4).length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-slate-200 dark:border-zinc-850 rounded-xl">
                    <p className="text-xs text-slate-400">No deposit records yet.</p>
                    <button
                      type="button"
                      onClick={() => openRecharge("mpesa")}
                      className="mt-2 text-xs font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline cursor-pointer"
                    >
                      Make your first deposit &rarr;
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {allDepositRecords.slice(0, 4).map((d) => (
                      <div
                        key={d.id}
                        className="p-2.5 rounded-xl border border-slate-100 dark:border-zinc-850 bg-slate-50/50 dark:bg-zinc-950 flex items-center justify-between"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            {d.paymentMethod === "mpesa" ? (
                              <Smartphone className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Coins className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                            )}
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {d.reference}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {new Date(d.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-extrabold text-emerald-600 dark:text-[#4ADE80] block">
                            +KES {d.amount.toLocaleString()}
                          </span>
                          <span className="text-[10px]">{getStatusBadge(d.status)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Box: Quick Buy & Recharges */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mb-1">
                  Deploy Proxies from Balance
                </h3>
                <p className="text-[11px] text-slate-400 mb-3">
                  Use your wallet balance for instant, zero-wait proxy activation.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Link
                    href="/buy?category=fb_marketplace"
                    className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 hover:border-blue-500/50 transition-all text-left group"
                  >
                    <span className="text-[11px] font-extrabold text-slate-900 dark:text-white block group-hover:text-blue-500">
                      FB Marketplace
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Dedicated residential</span>
                  </Link>

                  <Link
                    href="/buy?category=residential"
                    className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 hover:border-emerald-500/50 transition-all text-left group"
                  >
                    <span className="text-[11px] font-extrabold text-slate-900 dark:text-white block group-hover:text-emerald-500">
                      Residential Proxies
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Rotating IP pool</span>
                  </Link>

                  <Link
                    href="/buy?category=static_isp"
                    className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 hover:border-amber-500/50 transition-all text-left group"
                  >
                    <span className="text-[11px] font-extrabold text-slate-900 dark:text-white block group-hover:text-amber-500">
                      Static ISP Proxies
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">30-day dedicated IP</span>
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-zinc-850 mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Need crypto deposit?</span>
                <button
                  type="button"
                  onClick={() => openRecharge("ltc")}
                  className="text-xs font-bold text-amber-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span>Recharge via USDT / LTC</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DEPOSIT RECORD (MATCHES USER ATTACHED SCREENSHOTS 1 & 2)            */}
      {/* ========================================================================= */}
      {activeTab === "deposit-record" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-5 shadow-xs">
            {/* Top Filter Bar Matching Screenshot 1 & 2 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              {/* Left: Search ID with Blue Magnifying Glass Button */}
              <div className="flex items-center gap-1.5 w-full sm:w-80">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, Ref, TxID..."
                    className="w-full h-9 pl-3.5 pr-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Search deposits"
                  className="h-9 w-9 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white flex items-center justify-center shrink-0 transition-colors shadow-xs cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              {/* Right: Time Filter + Method Filter + Refresh Button */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Time Filter Select */}
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                  aria-label="Filter deposit time range"
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs font-semibold text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All time</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>

                {/* Method Filter */}
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  aria-label="Filter deposit payment method"
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs font-semibold text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All Methods</option>
                  <option value="mpesa">M-Pesa</option>
                  <option value="ltc">Litecoin (LTC)</option>
                </select>

                {/* Refresh Button */}
                <button
                  type="button"
                  onClick={() => fetchData(true)}
                  disabled={refreshing}
                  title="Refresh records"
                  className="h-9 w-9 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <RotateCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>

                {/* Deposit Trigger */}
                <button
                  type="button"
                  onClick={() => openRecharge("mpesa")}
                  className="h-9 px-3.5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Deposit</span>
                </button>
              </div>
            </div>

            {/* Table Content */}
            {loading ? (
              <div className="py-16 text-center">
                <PageLoader message="Loading deposit records..." size="sm" variant="brand" className="min-h-0 py-0" />
              </div>
            ) : filteredDeposits.length === 0 ? (
              /* EMPTY STATE MATCHING ATTACHED SCREENSHOT 1 & 2 */
              <div className="py-14 sm:py-20 text-center space-y-3">
                <div className="h-16 w-16 sm:h-20 sm:w-20 mx-auto rounded-full bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-400 dark:text-zinc-600 select-none">
                  <Receipt className="h-8 w-8 sm:h-9 sm:w-9 stroke-[1.5]" />
                </div>
                <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  No Usage Data
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  The data will be automatically updated once you start using proxies or make a deposit.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => openRecharge("mpesa")}
                    className="h-9.5 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Deposit Now</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-black hover:bg-transparent">
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5 pl-4">
                        Transaction ID
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Payment Method
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Amount
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Package
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Payment Time
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Status
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5 pr-4 text-right">
                        Operate
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDeposits.map((item) => {
                      const date = new Date(item.createdAt)
                      const formattedTime = date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })

                      return (
                        <TableRow
                          key={item.id}
                          className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors border-b border-slate-100 dark:border-zinc-850 last:border-0"
                        >
                          {/* Transaction ID */}
                          <TableCell className="py-3 pl-4">
                            <div className="flex items-center gap-1.5 font-mono">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[130px] sm:max-w-[160px]">
                                {item.reference}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(item.reference, item.id)}
                                title="Copy ID"
                                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                              >
                                {copiedId === item.id ? (
                                  <Check className="h-3 w-3 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          </TableCell>

                          {/* Payment Method */}
                          <TableCell className="py-3">
                            {getPaymentMethodBadge(item.paymentMethod)}
                          </TableCell>

                          {/* Amount */}
                          <TableCell className="py-3 text-xs font-black text-slate-900 dark:text-white">
                            <div>
                              <span>KES {item.amount.toLocaleString()}</span>
                              {item.amountUsdt && (
                                <span className="text-[10px] text-slate-400 font-semibold block">
                                  ${item.amountUsdt} USDT
                                </span>
                              )}
                            </div>
                          </TableCell>

                          {/* Package */}
                          <TableCell className="py-3 text-xs text-slate-600 dark:text-zinc-300 font-medium">
                            {formatPackageName(item)}
                          </TableCell>

                          {/* Payment Time */}
                          <TableCell className="py-3 text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {formattedTime}
                          </TableCell>

                          {/* Status */}
                          <TableCell className="py-3">
                            {getStatusBadge(item.status)}
                          </TableCell>

                          {/* Operate */}
                          <TableCell className="py-3 pr-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedTxDetail(item)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View</span>
                            </button>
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
      )}

      {/* ========================================================================= */}
      {/* TAB 3: TRANSACTION RECORD (FULL AUDIT LEDGER)                             */}
      {/* ========================================================================= */}
      {activeTab === "transaction-record" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black p-4 sm:p-5 shadow-xs">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-1.5 w-full sm:w-80">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by ID, Type, Receipt..."
                    className="w-full h-9 pl-3.5 pr-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Search transactions"
                  className="h-9 w-9 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white flex items-center justify-center shrink-0 transition-colors shadow-xs cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                  aria-label="Filter transaction time range"
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black text-xs font-semibold text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All time</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>

                <button
                  type="button"
                  onClick={() => fetchData(true)}
                  disabled={refreshing}
                  title="Refresh records"
                  className="h-9 w-9 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-black hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <RotateCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {/* Table Content */}
            {loading ? (
              <div className="py-16 text-center">
                <PageLoader message="Loading transaction records..." size="sm" variant="brand" className="min-h-0 py-0" />
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="py-14 sm:py-20 text-center space-y-2">
                <Receipt className="h-10 w-10 text-slate-400 mx-auto mb-1 stroke-[1.5]" />
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  No Transactions Recorded
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                  Your complete audit ledger of proxy purchases, deposits, and refunds will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-black hover:bg-transparent">
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5 pl-4">
                        Transaction ID
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Type
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Amount
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Package / Description
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Payment Time
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5">
                        Status
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase py-3.5 pr-4 text-right">
                        Operate
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((tx) => {
                      const isCredit = tx.type === "deposit" || tx.type === "refund"
                      const date = new Date(tx.createdAt)
                      const formattedTime = date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })

                      return (
                        <TableRow
                          key={tx.id}
                          className="hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors border-b border-slate-100 dark:border-zinc-850 last:border-0"
                        >
                          <TableCell className="py-3 pl-4">
                            <div className="flex items-center gap-1.5 font-mono">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[130px] sm:max-w-[160px]">
                                {tx.reference}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(tx.reference, tx.id)}
                                title="Copy ID"
                                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                              >
                                {copiedId === tx.id ? (
                                  <Check className="h-3 w-3 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          </TableCell>

                          <TableCell className="py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold capitalize ${
                              isCredit
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/20"
                                : "bg-blue-500/10 text-blue-600 dark:text-[#3B82F6] border border-blue-500/20"
                            }`}>
                              {isCredit ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                              <span>{tx.type}</span>
                            </span>
                          </TableCell>

                          <TableCell className="py-3 text-xs font-black">
                            <span className={isCredit ? "text-emerald-600 dark:text-[#4ADE80]" : "text-slate-900 dark:text-white"}>
                              {isCredit ? "+" : "-"}KES {tx.amount.toLocaleString()}
                            </span>
                          </TableCell>

                          <TableCell className="py-3 text-xs text-slate-600 dark:text-zinc-300 font-medium">
                            {formatPackageName(tx)}
                          </TableCell>

                          <TableCell className="py-3 text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {formattedTime}
                          </TableCell>

                          <TableCell className="py-3">
                            {getStatusBadge(tx.status)}
                          </TableCell>

                          <TableCell className="py-3 pr-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedTxDetail(tx)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#245BDB] dark:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View</span>
                            </button>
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
      )}

      {/* ========================================================================= */}
      {/* RECHARGE / DEPOSIT MODAL                                                  */}
      {/* ========================================================================= */}
      <RechargeModal
        isOpen={rechargeModalOpen}
        onClose={() => setRechargeModalOpen(false)}
        currentBalance={overview.balance}
        initialMethod={initialRechargeMethod}
        onSuccess={(newBal) => {
          if (newBal !== undefined) {
            setOverview((prev) => ({ ...prev, balance: newBal }))
          }
          fetchData(true)
        }}
      />

      {/* ========================================================================= */}
      {/* TRANSACTION DETAILS RECEIPT MODAL                                         */}
      {/* ========================================================================= */}
      {selectedTxDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-[#245BDB] dark:text-[#3B82F6]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Transaction Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTxDetail(null)}
                aria-label="Close transaction details"
                className="h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 dark:text-zinc-400">Reference:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white select-all">
                  {selectedTxDetail.reference}
                </span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 dark:text-zinc-400">Status:</span>
                <div>{getStatusBadge(selectedTxDetail.status)}</div>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 dark:text-zinc-400">Amount:</span>
                <span className="font-black text-sm text-slate-900 dark:text-white">
                  KES {selectedTxDetail.amount.toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 dark:text-zinc-400">Payment Method:</span>
                <div>{getPaymentMethodBadge(selectedTxDetail.paymentMethod)}</div>
              </div>

              {selectedTxDetail.receiptNumber && (
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 dark:text-zinc-400">Receipt / TxID:</span>
                  <span className="font-mono text-slate-700 dark:text-zinc-300 truncate max-w-[200px] select-all">
                    {selectedTxDetail.receiptNumber}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 dark:text-zinc-400">Timestamp:</span>
                <span className="text-slate-700 dark:text-zinc-300">
                  {new Date(selectedTxDetail.createdAt).toLocaleString()}
                </span>
              </div>

              {selectedTxDetail.resultDescription && (
                <div className="pt-2 border-t border-slate-100 dark:border-zinc-850">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">Audit Note:</span>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-950 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800">
                    {selectedTxDetail.resultDescription}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSelectedTxDetail(null)}
                className="w-full h-10 rounded-xl bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-800 dark:text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
