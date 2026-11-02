"use client"

import { useState } from "react"
import { toggleTwoFactor } from "@/app/dashboard/settings/actions"
import { ShieldCheck, ShieldOff, Loader2, MailCheck, AlertCircle } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"

interface SettingsTwoFactorFormProps {
  user: {
    email: string
    twoFactorEnabled?: boolean
  }
}

export function SettingsTwoFactorForm({ user }: SettingsTwoFactorFormProps) {
  const { toast } = useToast()
  const [enabled, setEnabled] = useState(!!user.twoFactorEnabled)
  const [isPending, setIsPending] = useState(false)

  const handleToggle = async (targetState: boolean) => {
    setIsPending(true)
    try {
      const result = await toggleTwoFactor(targetState)
      if (result.success) {
        setEnabled(!!result.enabled)
        toast({
          title: result.enabled ? "2FA Activated" : "2FA Deactivated",
          description: result.message,
        })
      } else {
        toast({
          variant: "destructive",
          title: "Update Failed",
          description: result.error,
        })
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update Two-Factor Authentication.",
      })
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#22252C] p-4 sm:p-6 transition-all shadow-xs space-y-4">
      {/* Header */}
      <div className="border-b border-slate-100 dark:border-[#22252C] pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2E90FA]" />
            <span>Email Two-Factor Authentication (2FA)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
            Require a 6-digit one-time passcode sent to your email whenever you sign in.
          </p>
        </div>

        {/* Status Pill */}
        <div className="shrink-0">
          {enabled ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-[#4ADE80] border border-emerald-500/30">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>2FA Activated</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800">
              <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-zinc-500" />
              <span>2FA Deactivated</span>
            </span>
          )}
        </div>
      </div>

      {/* Description & Behavior Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-850 bg-slate-50/60 dark:bg-zinc-950/70 p-3.5 sm:p-4 text-xs space-y-2">
        <div className="flex items-start gap-2.5">
          <MailCheck className="h-4 w-4 text-[#245BDB] dark:text-[#3B82F6] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-slate-700 dark:text-zinc-200 font-semibold leading-relaxed">
              {enabled
                ? "Two-factor authentication is active on this account."
                : "Two-factor authentication is currently disabled on this account."}
            </p>
            <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              When activated, a unique 6-digit verification code will be sent to{" "}
              <span className="font-mono font-bold text-slate-800 dark:text-zinc-200">{user.email}</span> every time you log in. When deactivated, you will log in with your email and password directly.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
          <span>Codes expire in 10 minutes and protect your proxies and wallet.</span>
        </div>

        <div>
          {enabled ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleToggle(false)}
              disabled={isPending}
              className="w-full sm:w-auto h-10 px-4 rounded-xl border border-rose-500/30 hover:border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold transition-all cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Deactivating...
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldOff className="h-3.5 w-3.5" />
                  <span>Deactivate Email 2FA</span>
                </span>
              )}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => handleToggle(true)}
              disabled={isPending}
              className="w-full sm:w-auto h-10 px-5 rounded-xl bg-gradient-to-r from-[#245BDB] to-[#1677FF] hover:opacity-95 text-white text-xs font-bold transition-all shadow-sm shadow-blue-500/20 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Activating...
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Activate Email 2FA</span>
                </span>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
