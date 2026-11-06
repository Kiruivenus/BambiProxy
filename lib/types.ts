import type { ObjectId } from "mongodb"

export type ProxyCategory = "fb_marketplace" | "residential" | "static_isp"

export function normalizeProxyCategory(category?: string | null): ProxyCategory {
  if (!category) return "residential"
  const c = category.toLowerCase().trim().replace(/[-\s]/g, "_")
  if (c === "static_isp" || c === "static" || c.includes("static")) return "static_isp"
  if (c === "fb_marketplace" || c === "fb" || c.includes("facebook") || c.includes("marketplace")) return "fb_marketplace"
  return "residential"
}

export interface Proxy {
  _id: ObjectId
  ip: string
  port: number
  username?: string
  password?: string
  country: string
  countryCode: string
  category?: ProxyCategory
  city?: string
  state?: string
  protocol?: "http" | "socks5" | "both"
  planDuration?: "daily" | "weekly" | "monthly" | "six_months" | "custom"
  validityDays?: number
  maxUsage: number
  currentUsage: number
  expiresAt: Date
  isActive: boolean
  status: "available" | "reserved" | "sold" | "expired" | "dead" | "disabled"
  createdAt: Date
}

export interface ProxyPurchase {
  _id: ObjectId
  userId: ObjectId
  proxyId: ObjectId
  orderId: ObjectId
  proxy: {
    ip: string
    port: number
    username?: string
    password?: string
    country: string
    countryCode: string
    category?: ProxyCategory
    city?: string
    state?: string
    protocol?: "http" | "socks5" | "both"
  }
  expiresAt: Date
  purchasedAt: Date
  uniqueCode?: string
  note?: string
  refunded?: boolean
  refundedAt?: Date
  refundAmount?: number
  refundTicketId?: ObjectId
  replacementCount?: number
  lastReplacedAt?: Date
  replacementHistory?: Array<{
    previousProxyId: ObjectId
    previousIp: string
    previousPort: number
    replacedAt: Date
  }>
}

export interface Order {
  _id: ObjectId
  userId: ObjectId
  country: string
  category?: ProxyCategory
  packageId?: string
  packageName?: string
  duration: "daily" | "term" | string
  price: number
  currency?: "KES" | "USD"
  quantity?: number
  phoneNumber?: string
  paymentMethod: "mpesa" | "balance" | "ltc"
  mpesaCheckoutRequestId?: string
  mpesaReceiptNumber?: string
  ltcTransactionId?: string
  ltcAddress?: string
  status: "pending" | "paid" | "failed" | "cancelled" | "expired" | "pending_verification"
  failureReason?: string
  createdAt: Date
  paidAt?: Date
  targetProxyId?: ObjectId // Store target proxy for M-Pesa orders
}

export interface TopUp {
  _id: ObjectId
  userId: ObjectId
  amount: number
  currency?: "KES" | "USD"
  phoneNumber?: string
  paymentMethod?: "mpesa" | "ltc"
  mpesaCheckoutRequestId?: string
  mpesaReceiptNumber?: string
  ltcTransactionId?: string
  status: "pending" | "completed" | "failed" | "pending_verification"
  failureReason?: string
  createdAt: Date
  completedAt?: Date
}

export interface Pricing {
  _id: ObjectId | string
  country: string
  countryCode?: string
  category?: ProxyCategory
  daily?: number // Price in KES
  priceKES?: number
  usdDaily?: number // Optional Price in USD
  description?: string
  features?: string[]
  isPopular?: boolean
  productType?: string
  durationDays?: number
  minQuantity?: number
  isEnabled?: boolean
  updatedAt?: Date
}

export interface EmailDomain {
  _id: ObjectId
  domain: string
  type: "gmail" | "rayproxy" | "custom"
  server?: string
  isEnabled: boolean
  createdAt: Date
}

export interface EmailPricing {
  _id: ObjectId
  domainId: ObjectId
  pricePerEmail: number
  isEnabled: boolean
  createdAt: Date
}

export interface Email {
  _id: ObjectId
  emailAddress: string
  password: string
  domain: string
  domainId: ObjectId
  server?: string
  status: "available" | "sold" | "reserved"
  createdAt: Date
}

export interface EmailPurchase {
  _id: ObjectId
  userId: ObjectId
  orderId: ObjectId
  emails: {
    emailAddress: string
    password: string
    domain: string
    server?: string
  }[]
  quantity: number
  domain: string
  totalPrice: number
  purchasedAt: Date
}

export interface EmailOrder {
  _id: ObjectId
  userId: ObjectId
  domain: string
  domainId: ObjectId
  quantity: number
  pricePerEmail: number
  totalPrice: number
  phoneNumber?: string
  paymentMethod: "mpesa" | "balance" | "ltc"
  mpesaCheckoutRequestId?: string
  mpesaReceiptNumber?: string
  status: "pending" | "paid" | "failed" | "cancelled"
  failureReason?: string
  createdAt: Date
  paidAt?: Date
}

export interface SupportConfig {
  _id?: ObjectId
  whatsappNumber: string
  whatsappGroup: string
  telegramAgent: string
  telegramGroup: string
  updatedAt?: Date
}

export interface WebsiteSettings {
  _id: ObjectId
  subscriptionActive?: boolean
  subscriptionDuration?: "1min" | "1day" | "1week" | "2weeks" | "1month"
  subscriptionExpiresAt?: Date
  lastPaymentAt?: Date
  updatedAt?: Date
  disableProxyPurchase?: boolean
  disableMpesaDeposits?: boolean
  disableEmailPurchase?: boolean
  disableUserRegistration?: boolean
  maintenanceMode?: boolean
  companyName?: string
  companyLogoUrl?: string
  smtpHost?: string
  smtpPort?: number
  smtpUser?: string
  smtpPass?: string
  smtpSender?: string
  showWhatsappModal?: boolean
  whatsappGroupUrl?: string
  telegramBotToken?: string
  telegramChatId?: string
  telegramSupportUrl?: string
  ltcAddress?: string
  kesToUsdRate?: number
  maxReplacementsPerProxy?: number
  replacementCooldownHours?: number
}

export interface Transaction {
  _id: ObjectId
  userId: ObjectId
  transactionId?: string
  reference: string
  phone?: string
  amount: number
  currency: string
  provider: string
  providerRequestId?: string
  providerCheckoutId?: string
  status: "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED"
  paymentMethod: string
  receiptNumber?: string
  resultCode?: string
  resultDescription?: string
  processedAt?: Date
  createdAt: Date
  updatedAt: Date
  type: "deposit" | "proxy" | "email"
  targetId?: ObjectId
}

export interface WalletLedger {
  _id: ObjectId
  userId: ObjectId
  amount: number
  type: "deposit" | "purchase" | "refund"
  reference: string
  transactionId?: ObjectId
  balanceBefore: number
  balanceAfter: number
  createdAt: Date
}

export interface Notification {
  _id: ObjectId
  userId: ObjectId
  title: string
  message: string
  type: "info" | "success" | "warning" | "error"
  read: boolean
  createdAt: Date
}

export interface SupportTicketMessage {
  _id: ObjectId
  senderId: ObjectId
  senderRole: "user" | "admin" | "superadmin"
  senderName: string
  message: string
  createdAt: Date
}

export interface SupportTicket {
  _id: ObjectId
  ticketNumber: string
  userId: ObjectId
  userEmail: string
  userName: string
  subject: string
  category: "general" | "residential_proxy" | "static_isp_proxy" | "payment" | "replacement" | "refund" | "other"
  priority: "low" | "medium" | "high" | "urgent"
  status: "open" | "in_progress" | "resolved" | "closed"
  purchaseId?: ObjectId
  proxyLabel?: string
  messages: SupportTicketMessage[]
  createdAt: Date
  updatedAt: Date
}

export interface LtcPayment {
  _id: ObjectId
  orderId?: ObjectId
  topUpId?: ObjectId
  userId: ObjectId
  userEmail: string
  amountLtc: number
  amountUsd: number
  amountKes: number
  receivingAddress: string
  customerTxId: string
  status: "pending_verification" | "approved" | "rejected"
  adminNotes?: string
  verifiedBy?: ObjectId
  verifiedAt?: Date
  createdAt: Date
  updatedAt: Date
}
