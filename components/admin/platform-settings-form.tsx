"use client"

import { useState } from "react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { updatePlatformSettings, type PlatformSettings } from "@/app/admin/platform-actions"
import { useToast } from "@/components/ui/use-toast"
import {
  ShieldAlert,
  ShoppingCart,
  Mail,
  CreditCard,
  UserX,
  Loader2,
  Building2,
  Image as ImageIcon,
  MessageCircle,
  Coins,
  Send,
} from "lucide-react"

interface PlatformSettingsFormProps {
  initialSettings: PlatformSettings
}

export function PlatformSettingsForm({ initialSettings }: PlatformSettingsFormProps) {
  const { toast } = useToast()
  const [settings, setSettings] = useState<PlatformSettings>(initialSettings)
  const [savingToggles, setSavingToggles] = useState<string | null>(null)
  const [savingBranding, setSavingBranding] = useState(false)
  const [brandingName, setBrandingName] = useState(initialSettings.companyName || "BAMBI PROXY")
  const [brandingLogo, setBrandingLogo] = useState(initialSettings.companyLogoUrl || "")

  const [savingSmtp, setSavingSmtp] = useState(false)
  const [smtpHost, setSmtpHost] = useState(initialSettings.smtpHost || "")
  const [smtpPort, setSmtpPort] = useState(initialSettings.smtpPort || 587)
  const [smtpUser, setSmtpUser] = useState(initialSettings.smtpUser || "")
  const [smtpPass, setSmtpPass] = useState(initialSettings.smtpPass || "")
  const [smtpSender, setSmtpSender] = useState(initialSettings.smtpSender || "")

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
  const [whatsappUrl, setWhatsappUrl] = useState(initialSettings.whatsappGroupUrl || "")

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
        companyLogoUrl: brandingLogo,
      })
      if (result.success) {
        setSettings((s) => ({ ...s, companyName: brandingName, companyLogoUrl: brandingLogo }))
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

  const handleSaveSmtp = async () => {
    setSavingSmtp(true)
    try {
      const result = await updatePlatformSettings({
        smtpHost,
        smtpPort: Number(smtpPort),
        smtpUser,
        smtpPass,
        smtpSender,
      })
      if (result.success) {
        setSettings((s) => ({
          ...s,
          smtpHost,
          smtpPort: Number(smtpPort),
          smtpUser,
          smtpPass,
          smtpSender,
        }))
        toast({ title: "SMTP Settings Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save SMTP settings." })
    } finally {
      setSavingSmtp(false)
    }
  }

  const handleSaveWhatsapp = async () => {
    setSavingWhatsapp(true)
    try {
      const result = await updatePlatformSettings({
        showWhatsappModal: showWhatsapp,
        whatsappGroupUrl: whatsappUrl,
      })
      if (result.success) {
        setSettings((s) => ({
          ...s,
          showWhatsappModal: showWhatsapp,
          whatsappGroupUrl: whatsappUrl,
        }))
        toast({ title: "WhatsApp Settings Saved", description: result.message })
      } else {
        toast({ variant: "destructive", title: "Error", description: result.error })
      }
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save WhatsApp settings." })
    } finally {
      setSavingWhatsapp(false)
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Platform Toggles */}
        <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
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
                        : "bg-slate-50 dark:bg-[#0B0D12] border-slate-100 dark:border-[#181D29]"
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
        <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
          <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Branding & Identity</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Customize how BAMBI PROXY presents itself across navigation and emails.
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
                placeholder="BAMBI PROXY"
                className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyLogo" className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-zinc-300">
                <ImageIcon className="h-4 w-4 text-slate-400" />
                Custom Logo URL (Optional)
              </Label>
              <Input
                id="companyLogo"
                value={brandingLogo}
                onChange={(e) => setBrandingLogo(e.target.value)}
                placeholder="https://bambiproxy.com/logo.png"
                className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
              />
              <p className="text-xs text-slate-400 dark:text-zinc-500">
                Leave empty to use the built-in BAMBI PROXY vector brand mark.
              </p>
            </div>

            {brandingLogo && (
              <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-[#0B0D12] rounded-xl border border-slate-100 dark:border-[#181D29]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brandingLogo}
                  alt="Brand logo preview"
                  className="h-10 w-auto max-w-[150px] rounded-lg object-contain border border-slate-200 dark:border-[#181D29]"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).style.display = "none"
                  }}
                />
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">Logo Preview</p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-400">{brandingName}</p>
                </div>
              </div>
            )}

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

      {/* Card 3: Litecoin (LTC) & Currency Settings + Telegram Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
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
                className="h-11 font-mono text-xs bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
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
                className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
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

        <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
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
                className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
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
                  className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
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
                  className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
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

      {/* Card 4: SMTP Settings */}
      <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
        <div className="border-b border-slate-100 dark:border-[#181D29] pb-4 mb-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">SMTP Email Server Settings</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Configure your SMTP server to send transactional emails such as password reset verification codes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="smtpHost" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              SMTP Host
            </Label>
            <Input
              id="smtpHost"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              placeholder="e.g. smtp.gmail.com or mail.bambiproxy.com"
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpPort" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              SMTP Port
            </Label>
            <Input
              id="smtpPort"
              type="number"
              value={smtpPort}
              onChange={(e) => setSmtpPort(Number(e.target.value))}
              placeholder="587"
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpUser" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              SMTP Username
            </Label>
            <Input
              id="smtpUser"
              value={smtpUser}
              onChange={(e) => setSmtpUser(e.target.value)}
              placeholder="support@bambiproxy.com"
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpPass" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              SMTP Password
            </Label>
            <Input
              id="smtpPass"
              type="password"
              value={smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
              placeholder="••••••••••••••••"
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="smtpSender" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              SMTP Sender Email (From)
            </Label>
            <Input
              id="smtpSender"
              value={smtpSender}
              onChange={(e) => setSmtpSender(e.target.value)}
              placeholder="noreply@bambiproxy.com"
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
          </div>
        </div>

        <Button
          onClick={handleSaveSmtp}
          disabled={savingSmtp}
          className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-semibold rounded-xl px-6 h-11 w-full mt-6 cursor-pointer"
        >
          {savingSmtp ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving SMTP Settings...
            </>
          ) : (
            "Save SMTP Settings"
          )}
        </Button>
      </div>

      {/* Card 5: WhatsApp Modal Settings */}
      <div className="bg-white dark:bg-[#11151D] rounded-2xl border border-slate-200 dark:border-[#181D29] p-6 md:p-8">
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
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl border bg-slate-50 dark:bg-[#0B0D12] border-slate-100 dark:border-[#181D29]">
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

          <div className="space-y-2">
            <Label htmlFor="whatsappUrl" className="text-sm font-bold text-slate-700 dark:text-zinc-300">
              Community Group Invite URL
            </Label>
            <Input
              id="whatsappUrl"
              value={whatsappUrl}
              onChange={(e) => setWhatsappUrl(e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className="h-11 bg-white dark:bg-[#0B0D12] border border-slate-300 dark:border-[#181D29] rounded-xl px-4"
            />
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
    </div>
  )
}
