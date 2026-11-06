"use server"

import { requireAdmin } from "@/lib/auth"
import { getDb } from "@/lib/mongodb"

export interface PlatformSettings {
  disableProxyPurchase: boolean
  disableMpesaDeposits: boolean
  disableEmailPurchase: boolean
  disableUserRegistration: boolean
  maintenanceMode: boolean
  companyName: string
  companyLogoUrl: string
  smtpHost?: string
  smtpPort?: number
  smtpUser?: string
  smtpPass?: string
  smtpSender?: string
  resendApiKey?: string
  showWhatsappModal?: boolean
  communityModalDailyLimit?: number
  whatsappGroupUrl?: string
  telegramChannelUrl?: string
  facebookPageUrl?: string
  instagramProfileUrl?: string
  telegramBotToken?: string
  telegramChatId?: string
  telegramSupportUrl?: string
  ltcAddress?: string
  kesToUsdRate?: number
  maxReplacementsPerProxy?: number
  replacementCooldownHours?: number
}

const DEFAULT_SETTINGS: PlatformSettings = {
  disableProxyPurchase: false,
  disableMpesaDeposits: false,
  disableEmailPurchase: false,
  disableUserRegistration: false,
  maintenanceMode: false,
  companyName: "Bambi Proxy",
  companyLogoUrl: "/logo-light.png",
  smtpHost: "smtp.resend.com",
  smtpPort: 465,
  smtpUser: "resend",
  smtpPass: "",
  smtpSender: "notifications@bambiproxy.com",
  resendApiKey: "",
  showWhatsappModal: false,
  communityModalDailyLimit: 1,
  whatsappGroupUrl: "",
  telegramChannelUrl: "https://t.me/bambiproxy",
  facebookPageUrl: "https://facebook.com/bambiproxy",
  instagramProfileUrl: "https://instagram.com/bambiproxy",
  telegramBotToken: "",
  telegramChatId: "",
  telegramSupportUrl: "https://t.me/bambiproxy",
  ltcAddress: "",
  kesToUsdRate: 130,
  maxReplacementsPerProxy: 3,
  replacementCooldownHours: 3,
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  try {
    const db = await getDb()
    const doc = await db.collection("website_settings").findOne({})
    if (!doc) return DEFAULT_SETTINGS
    const rawCompanyName = (doc.companyName || "").trim()
    const normalizedCompanyName =
      !rawCompanyName ||
      rawCompanyName === "Market  Hub" ||
      rawCompanyName === "Market Hub" ||
      rawCompanyName.toUpperCase() === "BAMBI PROXY" ||
      rawCompanyName.toUpperCase() === "BAMBIPROXY"
        ? "Bambi Proxy"
        : rawCompanyName

    const smtpPass = doc.smtpPass ?? ""
    const resendApiKey = doc.resendApiKey || (smtpPass.startsWith("re_") ? smtpPass : "")

    return {
      disableProxyPurchase: doc.disableProxyPurchase ?? false,
      disableMpesaDeposits: doc.disableMpesaDeposits ?? false,
      disableEmailPurchase: doc.disableEmailPurchase ?? false,
      disableUserRegistration: doc.disableUserRegistration ?? false,
      maintenanceMode: doc.maintenanceMode ?? false,
      companyName: normalizedCompanyName,
      companyLogoUrl: "/logo-light.png",
      smtpHost: doc.smtpHost ?? "smtp.resend.com",
      smtpPort: doc.smtpPort ?? 465,
      smtpUser: doc.smtpUser ?? "resend",
      smtpPass,
      smtpSender: doc.smtpSender ?? "notifications@bambiproxy.com",
      resendApiKey,
      showWhatsappModal: doc.showWhatsappModal ?? false,
      communityModalDailyLimit:
        typeof doc.communityModalDailyLimit === "number" && doc.communityModalDailyLimit > 0
          ? doc.communityModalDailyLimit
          : 1,
      whatsappGroupUrl: doc.whatsappGroupUrl ?? "",
      telegramChannelUrl: doc.telegramChannelUrl || "https://t.me/bambiproxy",
      facebookPageUrl: doc.facebookPageUrl || "https://facebook.com/bambiproxy",
      instagramProfileUrl: doc.instagramProfileUrl || "https://instagram.com/bambiproxy",
      telegramBotToken: doc.telegramBotToken ?? "",
      telegramChatId: doc.telegramChatId ?? "",
      telegramSupportUrl: doc.telegramSupportUrl || "https://t.me/bambiproxy",
      ltcAddress: doc.ltcAddress ?? "",
      kesToUsdRate: doc.kesToUsdRate ?? 130,
      maxReplacementsPerProxy:
        typeof doc.maxReplacementsPerProxy === "number" && doc.maxReplacementsPerProxy >= 0
          ? doc.maxReplacementsPerProxy
          : 3,
      replacementCooldownHours:
        typeof doc.replacementCooldownHours === "number" && doc.replacementCooldownHours >= 0
          ? doc.replacementCooldownHours
          : 3,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export async function updatePlatformSettings(data: Partial<PlatformSettings>) {
  try {
    await requireAdmin()
    // Logo is fixed to the built-in horizontal rectangular brand logo and cannot be overridden via admin
    const { companyLogoUrl: _ignoredLogo, ...safeData } = data

    // If resendApiKey is updated, keep smtpPass in sync if it's Resend
    if (safeData.resendApiKey) {
      if (!safeData.smtpPass || safeData.smtpPass.startsWith("re_")) {
        safeData.smtpPass = safeData.resendApiKey
      }
    }

    if (safeData.maxReplacementsPerProxy !== undefined) {
      safeData.maxReplacementsPerProxy = Math.max(0, Math.min(20, Math.floor(Number(safeData.maxReplacementsPerProxy) || 0)))
    }

    if (safeData.replacementCooldownHours !== undefined) {
      safeData.replacementCooldownHours = Math.max(0, Math.min(168, Math.floor(Number(safeData.replacementCooldownHours) || 0)))
    }

    const db = await getDb()
    await db.collection("website_settings").updateOne(
      {},
      { $set: safeData },
      { upsert: true }
    )
    return { success: true, message: "Settings saved successfully" }
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "Forbidden") {
      return { success: false, error: "You are not authorized to change these settings." }
    }
    return { success: false, error: "Failed to save settings" }
  }
}

export async function sendTestEmailAction(targetEmail: string) {
  try {
    await requireAdmin()
    const { sendEmailDetailed, getStyledEmailTemplate } = await import("@/lib/mail")
    const testCode = Math.floor(100000 + Math.random() * 900000).toString()
    const content = `
      <div style="text-align: center; margin-bottom: 18px;">
        <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; color: #FFFFFF; font-size: 22px; font-weight: bold; background-color: #245BDB; text-align: center;">✉</div>
      </div>
      <h2>Resend Configuration Test</h2>
      <p>Hi Admin,</p>
      <p>This verification email confirms that your <strong>Bambi Proxy</strong> email dispatch system is operational and delivering properly via Resend.</p>
      <div class="code-box">
        <div class="code">${testCode}</div>
        <div class="code-subtitle">Sample Verification Code</div>
      </div>
      <p style="color: #64748B; font-size: 13px; line-height: 1.5;">Transactional emails (account verification, password reset codes, 2FA logins, and deposit confirmations) will be delivered smoothly to your users.</p>
    `
    const html = getStyledEmailTemplate("Resend Email Test", content, "Official Bambi Proxy Notification System", "Bambi Proxy")
    const result = await sendEmailDetailed({
      to: targetEmail,
      subject: `${testCode} is your Bambi Proxy test verification code`,
      html,
    })

    if (result.success) {
      return { success: true, message: `Test email successfully delivered to ${targetEmail}!` }
    } else {
      return {
        success: false,
        error: result.error || "Email delivery failed. Please verify your Resend API Key permissions."
      }
    }
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to send test email" }
  }
}
