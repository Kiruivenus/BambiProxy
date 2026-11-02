"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/Sidebar"
import { Header } from "@/components/header"

interface DashboardLayoutClientProps {
  user: { email: string; name: string; role: string }
  children: React.ReactNode
}

export function DashboardLayoutClient({ user, children }: DashboardLayoutClientProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = usePathname()

  // Close toggled menu automatically when route changes
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Close on Escape key & lock body scroll while menu overlay is open
  useEffect(() => {
    if (!menuOpen) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [menuOpen])

  const isWalletOrTopup = pathname === "/topup" || pathname?.startsWith("/dashboard/wallet")
  const isSettings = pathname === "/dashboard/settings" || pathname === "/settings"

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      {/* Top Fixed Header */}
      <Header
        user={user}
        withLayout
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
      />

      {/* Body below Fixed Top Header (pt-16) */}
      <div className="pt-16 flex min-h-screen">
        {/* Desktop Persistent Visible Icon Rail (64px wide) */}
        <aside className="hidden md:block fixed top-16 bottom-0 left-0 w-16 z-30">
          <Sidebar user={user} collapsed />
        </aside>

        {/* Toggled Nav Menu Drawer: 100% width on smartphone, 300px slide-over on desktop */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[1px] animate-in fade-in duration-150"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="fixed inset-y-0 left-0 z-50 w-full md:w-[300px] h-[100dvh] animate-in slide-in-from-left duration-200"
            >
              <Sidebar user={user} onClose={() => setMenuOpen(false)} />
            </aside>
          </>
        )}

        {/* Main Content Viewport offset by 64px desktop icon rail */}
        <div className="flex-1 flex flex-col min-w-0 md:pl-16">
          <main
            className={`flex-1 w-full animate-fade-in ${
              pathname === "/dashboard"
                ? "p-2 sm:p-2.5"
                : isWalletOrTopup
                  ? "p-0"
                  : isSettings
                    ? "p-2 sm:p-3 md:p-4"
                    : "p-4 sm:p-6"
            }`}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
