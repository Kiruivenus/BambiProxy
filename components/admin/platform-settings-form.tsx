"use client"

import { useState } from "react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  updatePlatformSettings,
  sendTestEmailAction,
  type PlatformSettings,
} from "@/app/admin/platform-actions"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import {
  ShieldAlert,
  ShoppingCart,
  Mail,
  CreditCard,
  UserX,
  Loader2,
  Building2,
  MessageCircle,
  Coins,
  Send,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  RefreshCw,
} from "lucide-react"

interface PlatformSettingsFormProps {
  initialSettings: PlatformSettings
}

export function PlatformSettingsForm({ initialSettings }: PlatformSettingsFormProps) {
  const { toast } = useToast()
  const [settings, setSettings] = useState<PlatformSettings>(initialSettings)
  const [savingToggles, setSavingToggles] = useState<string | null>(null)
  const [savingBranding, setSavingBranding] = useState(false)
  const [brandingName, setBrandingName] = useState(initialSettings.companyName || "Bambi Proxy")

  const [savingLtc, setSavingLtc] = useState(false)
  const [ltcAddress, setLtcAddress] = useState(initialSettings.ltcAddress || "")
  const [kesToUsdRate, setKesToUsdRate] = useState(initialSettings.kesToUsdRate || 130)

  const [savingTelegram, setSavingTelegram] = useState(false)
  const [telegramBotToken, setTelegramBotToken] = useState(initialSettings.telegramBotToken || "")
  const [telegramChatId, setTelegramChatId] = useState(initialSettings.telegramChatId || "")
  const [telegramSupportUrl, setTelegramSupportUrl] = useState(
    initialSettings.telegramSupportUrl || "https://t.me/bambiproxy"
  )

  const [savingWhatsapp, setSavingWhatsapp] = useState(false)
  const [showWhatsapp, setShowWhatsapp] = useState(initialSettings.showWhatsappModal || false)
  const [communityDailyLimit, setCommunityDailyLimit] = useState(
    initialSettings.communityModalDailyLimit ?? 1
  )
  const [whatsappUrl, setWhatsappUrl] = useState(initialSettings.whatsappGroupUrl || "")
  const [telegramChannelUrl, setTelegramChannelUrl] = useState(
    initialSettings.telegramChannelUrl || "https://t.me/bambiproxy"
  )
  const [facebookPageUrl, setFacebookPageUrl] = useState(
    initialSettings.facebookPageUrl || "https://facebook.com/bambiproxy"
  )
  const [instagramProfileUrl, setInstagramProfileUrl] = useState(
    initialSettings.instagramProfileUrl || "https://instagram.com/bambiproxy"
  )

  // Replacement limits state
  const [savingReplacements, setSavingReplacements] = useState(false)
  const [maxReplacements, setMaxReplacements] = useState(
    initialSettings.maxReplacementsPerProxy ?? 3
  )
  const [replacementCooldownHours, setReplacementCooldownHours] = useState(
    initialSettings.replacementCooldownHours ?? 3
  )

  // Email / Resend settings state
  const [savingEmail, setSavingEmail] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  const [resendApiKey, setResendApiKey] = useState(
    initialSettings.resendApiKey || initialSettings.smtpPass || ""
  )
  const [smtpSender, setSmtpSender] = useState(
    initialSettings.smtpSender || "notifications@bambiproxy.com"
  )
  const [smtpHost, setSmtpHost] = useState(initialSettings.smtpHost || "smtp.resend.com")
  const [smtpPort, setSmtpPort] = useState(initialSettings.smtpPort || 465)
  const [testingEmail, setTestingEmail] = useState(false)
  const [testEmailAddress, setTestEmailAddress] = useState("patrickkirui413@gmail.com")

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings")
      const data = await res.json()
      if (res.ok && data.settings) {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
        }))
        if (data.settings.maxReplacementsPerProxy !== undefined) {
          setMaxReplacements(data.settings.maxReplacementsPerProxy)
        }
        if (data.settings.replacementCooldownHours !== undefined) {
          setReplacementCooldownHours(data.settings.replacementCooldownHours)
        }
      }
    } catch (err) {
      console.error("Failed to sync admin settings:", err)
    }
  }

  const isSaving =
    savingToggles !== null ||
    savingBranding ||
    savingLtc ||
    savingTelegram ||
    savingWhatsapp ||
    savingReplacements ||
    savingEmail ||
    testingEmail

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(fetchSettings, {
    intervalMs: 25000,
    enabled: true,
    isPaused: isSaving,
  })

  const handleToggle = async (key: keyof PlatformSettings, value: boolean) => {
    const prev = settings[key]
    setSettings((s) => ({ ...s, [key]: value }))
    setSavingToggles(key)
    try {
      const result = await updatePlatformSettings({ [key]: value })
      if (result.success) {
        toast({ title: "Saved", description: result.message })
      } else {
        setSettings((s) => ({ ...s, [key]: prev }))
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      setSettings((s) => ({ ...s, [key]: prev }))
      toast({ variant: "destructive", title: "Error", description: "Failed to save." })
    } finally {
      setSavingToggles(null)
    }
  }

  const handleSaveBranding = async () => {
    setSavingBranding(true)
    try {
      const result = await updatePlatformSettings({
        companyName: brandingName,
      })
      if (result.success) {
        setSettings((s) => ({ ...s, companyName: brandingName }))
        toast({ title: "Branding Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save branding." })
    } finally {
      setSavingBranding(false)
    }
  }

  const handleSaveLtc = async () => {
    setSavingLtc(true)
    try {
      const rateNum = Number(kesToUsdRate) || 130
      const result = await updatePlatformSettings({
        ltcAddress: ltcAddress.trim(),
        kesToUsdRate: rateNum,
      })
      if (result.success) {
        setSettings((s) => ({ ...s, ltcAddress: ltcAddress.trim(), kesToUsdRate: rateNum }))
        toast({ title: "Crypto & Currency Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save Litecoin settings." })
    } finally {
      setSavingLtc(false)
    }
  }

  const handleSaveTelegram = async () => {
    setSavingTelegram(true)
    try {
      const result = await updatePlatformSettings({
        telegramBotToken: telegramBotToken.trim(),
        telegramChatId: telegramChatId.trim(),
        telegramSupportUrl: telegramSupportUrl.trim() || "https://t.me/bambiproxy",
      })
      if (result.success) {
        setSettings((s) => ({
          ...s,
          telegramBotToken: telegramBotToken.trim(),
          telegramChatId: telegramChatId.trim(),
          telegramSupportUrl: telegramSupportUrl.trim() || "https://t.me/bambiproxy",
        }))
        toast({ title: "Telegram Settings Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save Telegram settings." })
    } finally {
      setSavingTelegram(false)
    }
  }

  const handleSaveWhatsapp = async () => {
    setSavingWhatsapp(true)
    const validLimit = Math.max(1, Math.min(50, Number(communityDailyLimit) || 1))
    try {
      const result = await updatePlatformSettings({
        showWhatsappModal: showWhatsapp,
        communityModalDailyLimit: validLimit,
        whatsappGroupUrl: whatsappUrl,
        telegramChannelUrl,
        facebookPageUrl,
        instagramProfileUrl,
      })
      if (result.success) {
        setCommunityDailyLimit(validLimit)
        setSettings((s) => ({
          ...s,
          showWhatsappModal: showWhatsapp,
          communityModalDailyLimit: validLimit,
          whatsappGroupUrl: whatsappUrl,
          telegramChannelUrl,
          facebookPageUrl,
          instagramProfileUrl,
        }))
        toast({ title: "Community Settings Saved", description: "Official social media channels, daily popup limit, and community modal updated successfully." })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save Community settings." })
    } finally {
      setSavingWhatsapp(false)
    }
  }

  const handleSaveReplacements = async () => {
    setSavingReplacements(true)
    const validLimit = Math.max(0, Math.min(20, Number(maxReplacements) || 0))
    const validCooldown = Math.max(0, Math.min(168, Number(replacementCooldownHours) || 0))
    try {
      const result = await updatePlatformSettings({
        maxReplacementsPerProxy: validLimit,
        replacementCooldownHours: validCooldown,
      })
      if (result.success) {
        setMaxReplacements(validLimit)
        setReplacementCooldownHours(validCooldown)
        setSettings((s) => ({
          ...s,
          maxReplacementsPerProxy: validLimit,
          replacementCooldownHours: validCooldown,
        }))
        toast({
          title: "Replacement Policy Saved",
          description: `Each purchased proxy can now be replaced up to ${validLimit} times with a ${validCooldown}h cooldown.`,
        })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save replacement settings." })
    } finally {
      setSavingReplacements(false)
    }
  }

  const handleSaveEmail = async () => {
    setSavingEmail(true)
    try {
      const cleanKey = resendApiKey.trim()
      const cleanSender = smtpSender.trim() || "notifications@bambiproxy.com"
      const result = await updatePlatformSettings({
        resendApiKey: cleanKey,
        smtpPass: cleanKey,
        smtpSender: cleanSender,
        smtpHost: smtpHost.trim() || "smtp.resend.com",
        smtpPort: Number(smtpPort) || 465,
        smtpUser: "resend",
      })
      if (result.success) {
        setSettings((s) => ({
          ...s,
          resendApiKey: cleanKey,
          smtpPass: cleanKey,
          smtpSender: cleanSender,
          smtpHost: smtpHost.trim() || "smtp.resend.com",
          smtpPort: Number(smtpPort) || 465,
          smtpUser: "resend",
        }))
        toast({ title: "Email Settings Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save email settings." })
    } finally {
      setSavingEmail(false)
    }
  }

  const handleSendTestEmail = async () => {
    if (!testEmailAddress.trim()) {
      toast({ variant: "destructive", title: "Email Required", description: "Please enter a test recipient email address." })
      return
    }
    setTestingEmail(true)
    try {
      const res = await sendTestEmailAction(testEmailAddress.trim())
      if (res.success) {
        toast({
          title: "Test Email Sent Successfully!",
          description: res.message || `Verification test email delivered to ${testEmailAddress}.`,
        })
      } else {
        toast({
          variant: "destructive",
          title: "Delivery Failed",
          description: res.error || "Failed to send test email.",
        })
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Test Error",
        description: err.message || "Failed to trigger test email.",
      })
    } finally {
      setTestingEmail(false)
    }
  }

  const toggleItems = [
    {
      key: "maintenanceMode" as keyof PlatformSettings,
      label: "Maintenance Mode",
      description: "Turn off the entire user-facing app. Admins still have access.",
      icon: ShieldAlert,
      danger: true,
    },
    {
      key: "disableProxyPurchase" as keyof PlatformSettings,
      label: "Disable Proxy Purchase",
      description: "Stop all new proxy orders across the platform.",
      icon: ShoppingCart,
      danger: false,
    },
    {
      key: "disableEmailPurchase" as keyof PlatformSettings,
      label: "Disable Email Purchase",
      description: "Stop all new email account orders.",
      icon: Mail,
      danger: false,
    },
    {
      key: "disableMpesaDeposits" as keyof PlatformSettings,
      label: "Disable M-Pesa Deposits",
      description: "Hide M-Pesa top-up options for all users.",
      icon: CreditCard,
      danger: false,
    },
    {
      key: "disableUserRegistration" as keyof PlatformSettings,
      label: "Disable User Registration",
      description: "Prevent new accounts from signing up.",
      icon: UserX,
      danger: false,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Platform Settings & Control Center</h2>
          <p className="text-xs text-muted-foreground">Emergency toggles, branding, exchange rates, Telegram alerts, and Resend SMTP credentials</p>
        </div>
        <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
      </div>

      {/* Row 1: Platform Controls & Branding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Platform Toggles */}
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Platform Controls</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Toggle platform features on/off instantly. Changes take effect immediately.
            </p>
          </div>

          <div className="space-y-4">
            {toggleItems.map((item) => {
              const isActive = !!settings[item.key]
              const isSaving = savingToggles === item.key
              const Icon = item.icon
              return (
                <div
                  key={item.key}
                  className={`flex items-start justify-between gap-4 p-4 rounded-xl border transition-colors ${
                    isActive && item.danger
                      ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/35"
                      : isActive
                        ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/35"
                        : "bg-slate-50 dark:bg-black border-slate-100 dark:border-[#181D29]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                        isActive && item.danger
                          ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
                          : isActive
                            ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                            : "bg-slate-200 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <Label
                        htmlFor={item.key}
                        className={`text-sm font-bold cursor-pointer ${
                          isActive && item.danger
                            ? "text-red-700 dark:text-red-400"
                            : isActive
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-slate-800 dark:text-zinc-200"
                        }`}
                      >
                        {item.label}
                      </Label>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{item.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
                    <Switch
                      id={item.key}
                      checked={isActive}
                      onCheckedChange={(v) => handleToggle(item.key, v)}
                      disabled={isSaving}
                      className={isActive && item.danger ? "data-[state=checked]:bg-red-600" : ""}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Card 2: Branding & Identity */}
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Branding & Identity</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Customize how Bambi Proxy presents itself across navigation and emails.
            </p>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="companyName" className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-zinc-300">
                <Building2 className="h-4 w-4 text-slate-400" />
                Company / Platform Name
              </Label>
              <Input
                id="companyName"
                value={brandingName}
                onChange={(e) => setBrandingName(e.target.value)}
                placeholder="Bambi Proxy"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
            </div>

            <div className="p-4 bg-slate-50 dark:bg-black rounded-xl border border-slate-200 dark:border-[#181D29] space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">Official Horizontal Brand Logo</p>
              <div className="flex items-center py-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-light.png"
                  alt="Bambi Proxy Logo"
                  className="block dark:hidden h-9 w-auto object-contain"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-dark.png"
                  alt="Bambi Proxy Logo"
                  className="hidden dark:block h-9 w-auto object-contain"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                The horizontal rectangular logo with integrated site name is built-in and locked across the platform.
              </p>
            </div>

            <Button
              onClick={handleSaveBranding}
              disabled={savingBranding}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-2 cursor-pointer"
            >
              {savingBranding ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Branding"
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Row 2: Litecoin (LTC) & Telegram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Coins className="h-5 w-5 text-[#3B82F6]" />
              Litecoin (LTC) & Exchange Rate
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Configure your receiving LTC address for international crypto deposits and KES/USD conversion rate.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ltcAddress" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                Litecoin (LTC) Receiving Wallet Address
              </Label>
              <Input
                id="ltcAddress"
                value={ltcAddress}
                onChange={(e) => setLtcAddress(e.target.value)}
                placeholder="ltc1q... or L..."
                className="h-11 font-mono text-xs bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-xs text-slate-500 dark:text-zinc-500">
                Displayed to customers on the Wallet Top-Up page for manual/semi-automated LTC verification.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="kesToUsdRate" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                KES per 1 USD Exchange Rate
              </Label>
              <Input
                id="kesToUsdRate"
                type="number"
                min={1}
                value={kesToUsdRate}
                onChange={(e) => setKesToUsdRate(Number(e.target.value))}
                placeholder="130"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-xs text-slate-500 dark:text-zinc-500">
                Used to display USD pricing estimates and calculate KES wallet credit for LTC deposits.
              </p>
            </div>

            <Button
              onClick={handleSaveLtc}
              disabled={savingLtc}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-2 cursor-pointer"
            >
              {savingLtc ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Crypto Settings...
                </>
              ) : (
                "Save Litecoin & Currency Settings"
              )}
            </Button>
          </div>
        </div>

        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Send className="h-5 w-5 text-[#3B82F6]" />
              Telegram Bot Alerts & Support Link
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Receive real-time admin alerts for new orders, LTC deposits, low proxy stock, and support tickets.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="telegramSupportUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                Public Telegram Support URL
              </Label>
              <Input
                id="telegramSupportUrl"
                value={telegramSupportUrl}
                onChange={(e) => setTelegramSupportUrl(e.target.value)}
                placeholder="https://t.me/bambiproxy"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="telegramBotToken" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                  Admin Alert Bot Token
                </Label>
                <Input
                  id="telegramBotToken"
                  type="password"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder="123456:ABC-DEF..."
                  className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telegramChatId" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                  Admin Chat / Channel ID
                </Label>
                <Input
                  id="telegramChatId"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="-1001234567890"
                  className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
                />
              </div>
            </div>

            <Button
              onClick={handleSaveTelegram}
              disabled={savingTelegram}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-2 cursor-pointer"
            >
              {savingTelegram ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Telegram Settings...
                </>
              ) : (
                "Save Telegram Settings"
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Row 3: Resend Email Configuration & Community Modal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 5: Resend Email & Verification Codes */}
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#245BDB]" />
              Resend Email & Verification Codes
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Send registration verification codes, password resets, 2FA logins, and deposit receipts via Resend.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="resendApiKey" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  Resend API Key
                </Label>
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  {showApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showApiKey ? "Hide" : "Show"}
                </button>
              </div>
              <Input
                id="resendApiKey"
                type={showApiKey ? "text" : "password"}
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                placeholder="re_..."
                className="h-11 font-mono text-xs bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Created at <a href="https://resend.com/api-keys" target="_blank" rel="noreferrer" className="text-[#245BDB] underline">resend.com/api-keys</a> with <strong>Full Access</strong> (or sending permission for bambiproxy.com).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpSender" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                Sender Email (From Address)
              </Label>
              <Input
                id="smtpSender"
                value={smtpSender}
                onChange={(e) => setSmtpSender(e.target.value)}
                placeholder="notifications@bambiproxy.com"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4 font-mono text-xs"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Transactional emails show <strong>Bambi Proxy &lt;{smtpSender || "notifications@bambiproxy.com"}&gt;</strong> as the sender.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-slate-500 dark:text-zinc-400">SMTP Host</Label>
                <Input
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  placeholder="smtp.resend.com"
                  className="h-9 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#181D29] rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-slate-500 dark:text-zinc-400">SMTP Port</Label>
                <Input
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(Number(e.target.value))}
                  placeholder="465"
                  className="h-9 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#181D29] rounded-lg"
                />
              </div>
            </div>

            <Button
              onClick={handleSaveEmail}
              disabled={savingEmail}
              className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-2 cursor-pointer"
            >
              {savingEmail ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Email Settings...
                </>
              ) : (
                "Save Email Settings"
              )}
            </Button>

            {/* Test Email Section */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#181D29] space-y-3">
              <Label htmlFor="testEmailAddress" className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Live Verification Test
              </Label>
              <div className="flex gap-2">
                <Input
                  id="testEmailAddress"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="your-email@example.com"
                  className="h-10 text-xs bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-3"
                />
                <Button
                  onClick={handleSendTestEmail}
                  disabled={testingEmail}
                  variant="outline"
                  className="h-10 px-4 text-xs font-semibold rounded-xl border-[#245BDB] text-[#245BDB] hover:bg-blue-50 dark:hover:bg-blue-950/30 flex-shrink-0 cursor-pointer"
                >
                  {testingEmail ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "Send Test Email"
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Dispatches a real branded Bambi Proxy verification email to verify that Resend delivers to your inbox.
              </p>
            </div>
          </div>
        </div>

        {/* Card 6: WhatsApp Modal Settings */}
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-emerald-500" />
              Community Announcement Modal
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Optionally display an invitation modal inside the customer workspace for community stock updates.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl border bg-slate-50 dark:bg-black border-slate-100 dark:border-[#181D29]">
              <div className="flex flex-col">
                <Label htmlFor="showWhatsapp" className="text-sm font-bold text-slate-800 dark:text-zinc-200 cursor-pointer">
                  Enable Community Modal
                </Label>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Show the popup invitation to users in their dashboard.
                </p>
              </div>
              <Switch id="showWhatsapp" checked={showWhatsapp} onCheckedChange={setShowWhatsapp} />
            </div>

            {/* Daily Pop-Up Limit Field */}
            <div className="space-y-2 p-4 rounded-xl border bg-slate-50/50 dark:bg-black border-slate-100 dark:border-[#181D29]">
              <div className="flex items-center justify-between">
                <Label htmlFor="communityDailyLimit" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-cyan-500" />
                  Daily Pop-Up Limit (Times per Day)
                </Label>
                <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                  {communityDailyLimit} {communityDailyLimit === 1 ? "time" : "times"} per day
                </span>
              </div>
              <Input
                id="communityDailyLimit"
                type="number"
                min={1}
                max={50}
                value={communityDailyLimit}
                onChange={(e) => setCommunityDailyLimit(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
                placeholder="5"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4 font-mono font-semibold text-slate-900 dark:text-white"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Sets how many times this modal will pop up for a client in a single day as they scroll through or visit the dashboard (e.g. set to 5 for 5 popups a day).
              </p>
            </div>

            {/* Field 1: WhatsApp Group */}
            <div className="space-y-2">
              <Label htmlFor="whatsappUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                WhatsApp Group Invite URL
              </Label>
              <Input
                id="whatsappUrl"
                value={whatsappUrl}
                onChange={(e) => setWhatsappUrl(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Official BAMBI PROXY WhatsApp group invitation link for announcements &amp; updates.
              </p>
            </div>

            {/* Field 2: Telegram Channel */}
            <div className="space-y-2">
              <Label htmlFor="telegramChannelUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Telegram Channel Invite URL
              </Label>
              <Input
                id="telegramChannelUrl"
                value={telegramChannelUrl}
                onChange={(e) => setTelegramChannelUrl(e.target.value)}
                placeholder="https://t.me/bambiproxy"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Official BAMBI PROXY Telegram broadcast channel link for service info &amp; alerts.
              </p>
            </div>

            {/* Field 3: Facebook Page */}
            <div className="space-y-2">
              <Label htmlFor="facebookPageUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Facebook Page URL
              </Label>
              <Input
                id="facebookPageUrl"
                value={facebookPageUrl}
                onChange={(e) => setFacebookPageUrl(e.target.value)}
                placeholder="https://facebook.com/bambiproxy"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Official BAMBI PROXY Facebook page link for promotions &amp; updates.
              </p>
            </div>

            {/* Field 4: Instagram Profile */}
            <div className="space-y-2">
              <Label htmlFor="instagramProfileUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-pink-500" />
                Instagram Profile URL
              </Label>
              <Input
                id="instagramProfileUrl"
                value={instagramProfileUrl}
                onChange={(e) => setInstagramProfileUrl(e.target.value)}
                placeholder="https://instagram.com/bambiproxy"
                className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                Official BAMBI PROXY Instagram profile link for business information &amp; marketing.
              </p>
            </div>
          </div>

          <Button
            onClick={handleSaveWhatsapp}
            disabled={savingWhatsapp}
            className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-6 cursor-pointer"
          >
            {savingWhatsapp ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving Community Settings...
              </>
            ) : (
              "Save Community Settings"
            )}
          </Button>
        </div>

        {/* Card 7: Proxy Replacement Policy & Limits */}
        <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#181D29] p-4 sm:p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-[#245BDB] dark:text-[#3B82F6]" />
              Proxy Replacement Policy &amp; Limits
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Configure automated 1-click proxy replacement rules. Each purchased proxy gets this replacement allocation independently.
            </p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 1: Max Replacements */}
              <div className="space-y-2 p-4 rounded-xl border bg-slate-50/50 dark:bg-black border-slate-100 dark:border-[#181D29]">
                <div className="flex items-center justify-between">
                  <Label htmlFor="maxReplacements" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Maximum Replacements per Proxy
                  </Label>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                    {maxReplacements} {maxReplacements === 1 ? "replacement" : "replacements"} per proxy
                  </span>
                </div>
                <Input
                  id="maxReplacements"
                  type="number"
                  min={0}
                  max={20}
                  value={maxReplacements}
                  onChange={(e) => setMaxReplacements(Math.max(0, Math.min(20, parseInt(e.target.value) || 0)))}
                  placeholder="3"
                  className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4 font-mono font-semibold text-slate-900 dark:text-white"
                />
                <p className="text-[11px] text-slate-500 dark:text-zinc-500 leading-relaxed">
                  Sets the maximum number of automated replacements a user can make on any single purchased proxy (e.g. 3 times). If a user buys 2 proxies, each proxy gets up to {maxReplacements} replacements independently. Once a proxy reaches the limit, replacements on it are disabled. If the user buys another proxy, that new proxy starts with {maxReplacements} replacements again.
                </p>
              </div>

              {/* Field 2: Replacement Cooldown Hours */}
              <div className="space-y-2 p-4 rounded-xl border bg-slate-50/50 dark:bg-black border-slate-100 dark:border-[#181D29]">
                <div className="flex items-center justify-between">
                  <Label htmlFor="replacementCooldownHours" className="text-sm font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    Replacement Cooldown (Hours)
                  </Label>
                  <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-md">
                    {replacementCooldownHours === 0
                      ? "Immediate (0 hrs)"
                      : `${replacementCooldownHours} ${replacementCooldownHours === 1 ? "hour" : "hours"} wait`}
                  </span>
                </div>
                <Input
                  id="replacementCooldownHours"
                  type="number"
                  min={0}
                  max={168}
                  value={replacementCooldownHours}
                  onChange={(e) => setReplacementCooldownHours(Math.max(0, Math.min(168, parseInt(e.target.value) || 0)))}
                  placeholder="3"
                  className="h-11 bg-white dark:bg-black border border-slate-300 dark:border-[#181D29] rounded-xl px-4 font-mono font-semibold text-slate-900 dark:text-white"
                />
                <p className="text-[11px] text-slate-500 dark:text-zinc-500 leading-relaxed">
                  Sets how long (in hours) a user must wait after purchasing or after their previous replacement before they can replace the proxy again. If set to 3, the Replace button unlocks after 3 hours. Set to 0 to allow immediate replacement without waiting.
                </p>
              </div>
            </div>
          </div>

          <Button
            onClick={handleSaveReplacements}
            disabled={savingReplacements}
            className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-6 cursor-pointer"
          >
            {savingReplacements ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving Replacement Settings...
              </>
            ) : (
              "Save Replacement Settings"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
