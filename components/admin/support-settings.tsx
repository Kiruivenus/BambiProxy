"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Save } from "lucide-react"
import { PageLoader } from "@/components/ui/infusion-spinner"
import { useToast } from "@/components/ui/use-toast"
import { useAdminPolling } from "@/lib/use-admin-polling"
import { SyncIndicator } from "@/components/admin/sync-indicator"
import { getAdminCache, setAdminCache, hasAdminCache } from "@/lib/admin-cache"

const defaultSupportSettings = {
  whatsappNumber: "",
  whatsappGroup: "",
  telegramAgent: "",
  telegramGroup: "",
}

export function SupportSettings() {
  const { toast } = useToast()
  const [settings, setSettings] = useState(() => getAdminCache("support_settings", defaultSupportSettings))
  const [loading, setLoading] = useState(() => !hasAdminCache("support_settings"))
  const [submitting, setSubmitting] = useState(false)
  const [isDirty, setIsDirty] = useState(false)

  const [error, setError] = useState<string | null>(null)

  const fetchSettings = async (silent = true) => {
    if (!silent && !settings.whatsappNumber && !settings.telegramAgent) {
      setLoading(true)
    }
    try {
      const res = await fetch("/api/admin/support/config")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to fetch support settings")
      if (!isDirty || !silent) {
        const fetched = data.config || settings
        setSettings(fetched)
        setAdminCache("support_settings", fetched)
      }
      setError(null)
    } catch (error: any) {
      console.error("Failed to fetch support settings:", error)
      if (!silent && !settings.whatsappNumber && !settings.telegramAgent) setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings(true)
  }, [])

  const { isRefreshing, lastUpdated, refresh } = useAdminPolling(
    async (silent = true) => {
      await fetchSettings(silent)
    },
    {
      intervalMs: 25000,
      enabled: true,
      isPaused: isDirty || submitting,
    }
  )

  const handleSave = async () => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/support/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })

      if (res.ok) {
        setIsDirty(false)
        setAdminCache("support_settings", settings)
        toast({
          title: "Success",
          description: "Support settings updated successfully",
        })
      } else {
        const data = await res.json()
        toast({
          title: "Error",
          description: data.error || "Failed to save settings",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to save settings:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (error && !settings.whatsappNumber && !settings.telegramAgent) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-destructive/10 p-4 mb-4">
          <Save className="h-12 w-12 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-destructive">Error Loading Settings</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
      </div>
    )
  }
  if (loading && !settings.whatsappNumber && !settings.telegramAgent) {
    return (
      <div className="flex items-center justify-center py-12">
        <PageLoader message="Loading support settings..." size="md" variant="brand" className="min-h-0 py-0" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="border-slate-200 dark:border-[#181D29] bg-white dark:bg-black">
        <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-6 pb-2">
          <div>
            <CardTitle className="text-base sm:text-lg">Support Contact Information</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Live WhatsApp and Telegram contact details for customer tickets & widgets</p>
          </div>
          <SyncIndicator isRefreshing={isRefreshing} onRefresh={refresh} lastUpdated={lastUpdated} />
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="whatsapp">WhatsApp Number</Label>
              <Input
                id="whatsapp"
                placeholder="254712345678"
                value={settings.whatsappNumber}
                onChange={(e) => {
                  setIsDirty(true)
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }}
              />
              <p className="text-xs text-muted-foreground">Format: country code + phone number (e.g., 254712345678)</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="whatsapp-group">WhatsApp Group Link</Label>
              <Input
                id="whatsapp-group"
                placeholder="https://chat.whatsapp.com/..."
                value={settings.whatsappGroup}
                onChange={(e) => {
                  setIsDirty(true)
                  setSettings({ ...settings, whatsappGroup: e.target.value })
                }}
              />
              <p className="text-xs text-muted-foreground">Paste the full WhatsApp group invitation link</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="telegram">Telegram Agent Handle</Label>
              <Input
                id="telegram"
                placeholder="your_telegram_handle"
                value={settings.telegramAgent}
                onChange={(e) => {
                  setIsDirty(true)
                  setSettings({ ...settings, telegramAgent: e.target.value })
                }}
              />
              <p className="text-xs text-muted-foreground">Username without @</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="telegram-group">Telegram Group Link</Label>
              <Input
                id="telegram-group"
                placeholder="https://t.me/your_group"
                value={settings.telegramGroup}
                onChange={(e) => {
                  setIsDirty(true)
                  setSettings({ ...settings, telegramGroup: e.target.value })
                }}
              />
              <p className="text-xs text-muted-foreground">Full Telegram group/channel link</p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={handleSave} disabled={submitting} className="flex gap-2">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
