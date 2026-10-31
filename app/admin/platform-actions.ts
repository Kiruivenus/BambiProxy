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
  showWhatsappModal?: boolean
  whatsappGroupUrl?: string
  telegramBotToken?: string
  telegramChatId?: string
  telegramSupportUrl?: string
  ltcAddress?: string
  kesToUsdRate?: number
}

const DEFAULT_SETTINGS: PlatformSettings = {
  disableProxyPurchase: false,
  disableMpesaDeposits: false,
  disableEmailPurchase: false,
  disableUserRegistration: false,
  maintenanceMode: false,
  companyName: "Bambi Proxy",
  companyLogoUrl: "/logo-light.png",
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpPass: "",
  smtpSender: "",
  showWhatsappModal: false,
  whatsappGroupUrl: "",
  telegramBotToken: "",
  telegramChatId: "",
  telegramSupportUrl: "https://t.me/bambiproxy",
  ltcAddress: "",
  kesToUsdRate: 130,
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

    return {
      disableProxyPurchase: doc.disableProxyPurchase ?? false,
      disableMpesaDeposits: doc.disableMpesaDeposits ?? false,
      disableEmailPurchase: doc.disableEmailPurchase ?? false,
      disableUserRegistration: doc.disableUserRegistration ?? false,
      maintenanceMode: doc.maintenanceMode ?? false,
      companyName: normalizedCompanyName,
      companyLogoUrl: "/logo-light.png",
      smtpHost: doc.smtpHost ?? "",
      smtpPort: doc.smtpPort ?? 587,
      smtpUser: doc.smtpUser ?? "",
      smtpPass: doc.smtpPass ?? "",
      smtpSender: doc.smtpSender ?? "",
      showWhatsappModal: doc.showWhatsappModal ?? false,
      whatsappGroupUrl: doc.whatsappGroupUrl ?? "",
      telegramBotToken: doc.telegramBotToken ?? "",
      telegramChatId: doc.telegramChatId ?? "",
      telegramSupportUrl: doc.telegramSupportUrl || "https://t.me/bambiproxy",
      ltcAddress: doc.ltcAddress ?? "",
      kesToUsdRate: doc.kesToUsdRate ?? 130,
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
