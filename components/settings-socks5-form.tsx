"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertTriangle, CheckCircle2, Dices, Eye, EyeOff, Loader2, Shield, Copy, Check, KeyRound } from "lucide-react"

function randomCredential(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  let out = ""
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return out
}

export function SettingsSocks5Form() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [copiedPreview, setCopiedPreview] = useState(false)

  useEffect(() => {
    fetch("/api/user/socks5")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUsername(data.socks5Username || "")
          setPassword(data.socks5Password || "")
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleGenerateRandom = () => {
    setError("")
    setSuccess("")
    setUsername(`bambi_${randomCredential(6).toLowerCase()}`)
    setPassword(randomCredential(12))
    setShowPassword(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setSaving(true)

    try {
      const res = await fetch("/api/user/socks5", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          socks5Username: username,
          socks5Password: password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Failed to save SOCKS5 credentials")
        return
      }
      setSuccess(
        username && password
          ? "SOCKS5 Login:Password saved and activated for all your proxies."
          : "Custom SOCKS5 Login:Password cleared."
      )
    } catch {
      setError("Network error saving SOCKS5 authentication settings")
    } finally {
      setSaving(false)
    }
  }

  const previewUser = username || "bambi_user"
  const previewPass = password ? (showPassword ? password : "••••••••") : "password123"
  const fullPreview = `${previewUser}:${password || "password123"}@12.34.56.78:12345`

  const handleCopyPreview = () => {
    navigator.clipboard.writeText(fullPreview)
    setCopiedPreview(true)
    setTimeout(() => setCopiedPreview(false), 2000)
  }

  return (
    <div className="bg-white dark:bg-[#141519] border border-slate-200 dark:border-[#22252C] rounded-2xl p-4 sm:p-6 transition-all shadow-xs">
      <div className="pb-3.5 border-b border-slate-100 dark:border-[#22252C] mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm sm:text-base font-black text-slate-900 dark:text-white">
              <Shield className="h-4 w-4 text-[#2E90FA]" />
              <span>Dedicated SOCKS5 Authentication</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
              Configure dedicated SOCKS5 username &amp; password credentials for your purchased proxies.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGenerateRandom}
            className="h-9 text-xs font-bold bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] gap-1.5 cursor-pointer rounded-xl shrink-0 hover:bg-slate-50 dark:hover:bg-[#181A20]"
          >
            <Dices className="h-3.5 w-3.5 text-[#2E90FA]" />
            <span>Generate Random</span>
          </Button>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-5">
        {/* Security Notice */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Important Security Notice</span>
          </div>
          <p className="text-xs leading-relaxed">
            Do <strong>not</strong> use your Bambi Proxy account login email or password as your proxy authentication credentials. Once activated, your proxies will authenticate using this dedicated username and password.
          </p>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#2E90FA]" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="socks5-user" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  SOCKS5 Username
                </Label>
                <Input
                  id="socks5-user"
                  type="text"
                  placeholder="e.g. bambi_user01"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-10 sm:h-11 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs sm:text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="socks5-pass" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  SOCKS5 Password
                </Label>
                <div className="relative">
                  <Input
                    id="socks5-pass"
                    type={showPassword ? "text" : "password"}
                    placeholder="e.g. K9mP4xR2vQ8n"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 sm:h-11 pr-10 bg-white dark:bg-[#111318] border-slate-200 dark:border-[#262934] rounded-xl text-xs sm:text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer p-1"
                    aria-label={showPassword ? "Hide SOCKS5 password" : "Show SOCKS5 password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Credential Format Preview */}
            <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Proxy String Format Preview
                </span>
                <code className="text-xs font-mono font-bold text-[#245BDB] dark:text-[#2E90FA] truncate block">
                  {previewUser}:{previewPass}@IP:PORT
                </code>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyPreview}
                className="h-8 text-xs font-bold gap-1 text-slate-600 dark:text-slate-300 shrink-0 hover:bg-slate-200 dark:hover:bg-[#181A20]"
              >
                {copiedPreview ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedPreview ? "Copied" : "Copy Format"}</span>
              </Button>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1D74F2] text-white text-xs sm:text-sm font-bold shadow-sm shadow-blue-500/20 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                Save SOCKS5 Credentials
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
