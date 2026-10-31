"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertTriangle, CheckCircle2, Dices, Eye, EyeOff, Loader2, Shield } from "lucide-react"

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
          ? "SOCKS5 Login:Password saved and activated."
          : "Custom SOCKS5 Login:Password cleared."
      )
    } catch {
      setError("Network error saving SOCKS5 authentication settings")
    } finally {
      setSaving(false)
    }
  }

  const previewUser = username || "Bambi"
  const previewPass = password ? (showPassword ? password : "••••••••") : "Bambi"

  return (
    <Card className="bg-white dark:bg-[#0B0D12] border-slate-200 dark:border-[#181D29] rounded-2xl">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Shield className="h-5 w-5 text-[#245BDB] dark:text-[#3B82F6]" />
              <span>Change SOCKS5 Login:Password</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure dedicated SOCKS5 username &amp; password authentication for your purchased proxies.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGenerateRandom}
            className="h-9 text-xs font-bold bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] gap-1.5"
          >
            <Dices className="h-3.5 w-3.5 text-[#245BDB] dark:text-[#3B82F6]" />
            <span>Generate Random</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Security Notice (Section 17) */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 space-y-1">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Important Security Notice</span>
          </div>
          <p>
            Do <strong>not</strong> use your BAMBI PROXY account login email or password as your SOCKS5 proxy
            authentication credentials. Once activated, applicable proxies use format{" "}
            <code className="font-mono font-bold">
              {previewUser}:{previewPass}@12.34.56.78:12345
            </code>
            .
          </p>
        </div>

        {loading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#245BDB]" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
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
                  className="h-11 bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] text-xs font-mono"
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
                    className="h-11 pr-10 bg-white dark:bg-[#11151D] border-slate-200 dark:border-[#181D29] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label={showPassword ? "Hide SOCKS5 password" : "Show SOCKS5 password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-xl bg-[#245BDB] hover:bg-[#1677FF] text-white text-xs font-bold"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Save Authentication Settings
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

