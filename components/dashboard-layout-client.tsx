"use client"

import type React from "react"
import { useState } from "react"
import { Sidebar } from "@/components/Sidebar"
import { Header } from "@/components/header"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"

interface DashboardLayoutClientProps {
  user: { email: string; name: string; role: string }
  children: React.ReactNode
}

export function DashboardLayoutClient({ user, children }: DashboardLayoutClientProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      {/* Top Fixed Header */}
      <Header
        user={user}
        withLayout
        sidebarCollapsed={sidebarCollapsed}
        onToggleDesktopSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onOpenMobile={() => setMobileOpen(true)}
      />

      {/* Body below Fixed Top Header (pt-16) */}
      <div className="pt-16 flex min-h-screen">
        {/* Persistent fixed desktop left sidebar below h-16 header */}
        <aside
          className={`hidden md:block fixed top-16 bottom-0 left-0 z-30 transition-all duration-200 ${
            sidebarCollapsed ? "w-16" : "w-64"
          }`}
        >
          <Sidebar user={user} collapsed={sidebarCollapsed} />
        </aside>

        {/* Mobile menu drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="p-0 w-64 h-full border-r border-slate-200 dark:border-[#22252B]">
            <SheetTitle className="sr-only">Navigation Sidebar</SheetTitle>
            <Sidebar user={user} showTopLogo onCloseMobile={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        {/* Main Content Viewport offset by desktop sidebar width */}
        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
            sidebarCollapsed ? "md:pl-16" : "md:pl-64"
          }`}
        >
          <main className="flex-1 p-5 sm:p-6 md:p-8 max-w-6xl w-full mx-auto animate-fade-in">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
