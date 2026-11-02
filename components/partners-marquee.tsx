"use client"

import type React from "react"
import { Heart } from "lucide-react"

interface PartnerLogoItem {
  id: string
  name: string
  render: () => React.ReactNode
}

const PARTNER_LOGOS: PartnerLogoItem[] = [
  {
    id: "dolphin-anty",
    name: "Dolphin{anty}",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-slate-300/75 dark:bg-[#4A4E58] text-white dark:text-black">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M9 5.5c4.2 0 7.2 2.8 7.2 6.5S13.2 18.5 9 18.5c1.9-1.5 3-3.8 3-6.5S10.9 7 9 5.5z" />
          </svg>
        </span>
        <span className="text-[19px] tracking-tight flex items-baseline">
          <span className="font-bold text-slate-700 dark:text-[#D1D5DB]">Dolphin</span>
          <span className="font-light text-slate-500 dark:text-[#9CA3AF] font-mono text-[18px]">{"{anty}"}</span>
        </span>
      </div>
    ),
  },
  {
    id: "xlogin",
    name: "XLogin",
    render: () => (
      <div className="inline-flex items-center gap-2 select-none">
        <svg viewBox="0 0 32 32" className="h-8 w-8 text-slate-600 dark:text-[#9CA3AF]" fill="none" aria-hidden="true">
          <path
            d="M16 4.5a11.5 11.5 0 1 1-8.2 3.4"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <polyline
            points="7 4.2 7.5 8.5 11.8 8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 12.2l7.6 7.6M19.8 12.2l-7.6 7.6"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
        <span className="text-[18px] font-bold tracking-[0.14em] uppercase text-slate-600 dark:text-[#9CA3AF]">
          LOGIN
        </span>
      </div>
    ),
  },
  {
    id: "morelogin",
    name: "MoreLogin",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <svg viewBox="0 0 32 24" className="h-6 w-8" fill="none" aria-hidden="true">
          <path
            d="M2 19L10.5 7.5L16 14.5L11.5 19H2Z"
            className="fill-slate-400 dark:fill-[#7C828E]"
          />
          <path
            d="M11.5 19L20.5 6.5L30 19H21.5L17.5 13.5L13 19H11.5Z"
            className="fill-slate-700 dark:fill-[#E5E7EB]"
          />
        </svg>
        <span className="text-[20px] font-bold tracking-tight text-slate-800 dark:text-[#F3F4F6]">
          MoreLogin
        </span>
      </div>
    ),
  },
  {
    id: "multilogin",
    name: "Multilogin",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle
            cx="15"
            cy="12"
            r="6.5"
            stroke="currentColor"
            strokeWidth="3.2"
            className="text-slate-500 dark:text-[#9CA3AF]"
          />
          <path
            d="M8.5 24.5c2.2-3.4 5.2-5 9-5 2.7 0 5.1.9 7 2.8l-3.8 3.6c-1.1-1-2.3-1.4-3.8-1.4-2.1 0-3.9.9-5.3 2.8L8.5 24.5z"
            className="fill-slate-400 dark:fill-[#6B7280]"
          />
        </svg>
        <span className="text-[17px] font-extrabold tracking-[0.06em] uppercase text-slate-800 dark:text-[#F3F4F6]">
          MULTILOGIN
        </span>
      </div>
    ),
  },
  {
    id: "browserscan",
    name: "BrowserScan",
    render: () => (
      <div className="inline-flex items-center select-none">
        <span className="text-[21px] tracking-tight text-slate-800 dark:text-[#F3F4F6]">
          <span className="font-normal">Browser</span>
          <span className="font-extrabold">Sc</span>
          <span className="font-extrabold relative inline-block">
            a
            <span className="absolute left-0 right-0 -top-0.5 h-[2.5px] bg-slate-800 dark:bg-[#F3F4F6] rounded-full" />
          </span>
          <span className="font-extrabold">n</span>
        </span>
      </div>
    ),
  },
  {
    id: "genlogin",
    name: "Genlogin",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 dark:bg-[#2B2F37] text-slate-700 dark:text-[#D1D5DB]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d="M12 3l3.2 4.1 4.3-1.3-1.8 4.6 2.8 3.2-4.2 1.2c-.8 2.5-2.9 4.2-5.7 4.2-3.6 0-6.4-2.8-6.4-6.4 0-2.6 1.5-4.9 3.8-5.9L7.6 4l3.2 1.8L12 3z" />
          </svg>
        </span>
        <span className="text-[20px] font-bold tracking-tight text-slate-800 dark:text-[#F3F4F6]">
          Genlogin
        </span>
      </div>
    ),
  },
  {
    id: "adspower",
    name: "AdsPower",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-slate-300/80 dark:bg-[#525763] text-slate-900 dark:text-black">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M5 5l7 4.2L19 5l-4.2 7L19 19l-7-4.2L5 19l4.2-7L5 5z" />
          </svg>
        </span>
        <span className="text-[20px] font-bold tracking-tight text-slate-600 dark:text-[#AEB4C0]">
          AdsPower
        </span>
      </div>
    ),
  },
  {
    id: "gologin",
    name: "GoLogin",
    render: () => (
      <div className="inline-flex items-center gap-2 select-none">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-500 dark:border-[#9CA3AF] text-xs font-black text-slate-700 dark:text-[#E5E7EB]">
          G
        </span>
        <span className="text-[20px] font-bold tracking-tight text-slate-700 dark:text-[#D1D5DB]">
          GoLogin
        </span>
      </div>
    ),
  },
  {
    id: "octobrowser",
    name: "Octo Browser",
    render: () => (
      <div className="inline-flex items-center gap-2.5 select-none">
        <svg viewBox="0 0 24 24" className="h-7 w-7 text-slate-600 dark:text-[#9CA3AF]" fill="currentColor" aria-hidden="true">
          <path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.9 3.3 6.2V20a1 1 0 0 0 1.6.8l1.6-1.2 1 1a1 1 0 0 0 1.4 0l1-1 1.6 1.2a1 1 0 0 0 1.6-.8v-3.3c2-1.3 3.3-3.6 3.3-6.2A7.5 7.5 0 0 0 12 3zm-2.5 7.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" />
        </svg>
        <span className="text-[19px] font-bold tracking-tight text-slate-700 dark:text-[#D1D5DB]">
          Octo Browser
        </span>
      </div>
    ),
  },
]

export function PartnersMarquee() {
  return (
    <section
      aria-label="Trusted Partners"
      className="py-12 sm:py-14 bg-white dark:bg-black border-b border-slate-200 dark:border-[#181D29] overflow-hidden transition-colors"
    >
      <div className="w-full mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
        {/* Centered Header: Trusted by 50+ Partners ♡ */}
        <div className="flex items-center justify-center gap-2 mb-9 sm:mb-10">
          <span className="text-[14px] sm:text-[15px] font-medium text-slate-600 dark:text-[#B4B9C2] tracking-tight">
            Trusted by 50+ Partners
          </span>
          <Heart className="h-4 w-4 text-slate-500 dark:text-[#9CA3AF] stroke-[1.75]" />
        </div>

        {/* Right-to-Left Auto-Scrolling Marquee Container */}
        <div className="partners-marquee-wrap relative w-full overflow-hidden">
          {/* Left Smooth Edge Fade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-20 sm:w-32 z-10 bg-gradient-to-r from-white via-white/85 to-transparent dark:from-black dark:via-black/85 dark:to-transparent"
          />

          {/* Track scrolling continuously from right to left */}
          <div className="partners-marquee-track items-center">
            {/* Copy A */}
            <div className="flex items-center gap-14 sm:gap-20 pr-14 sm:pr-20 shrink-0">
              {PARTNER_LOGOS.map((partner) => (
                <div
                  key={`a-${partner.id}`}
                  className="opacity-80 hover:opacity-100 transition-opacity duration-200 shrink-0"
                  title={partner.name}
                >
                  {partner.render()}
                </div>
              ))}
            </div>

            {/* Copy B (seamless loop duplicate) */}
            <div className="flex items-center gap-14 sm:gap-20 pr-14 sm:pr-20 shrink-0" aria-hidden="true">
              {PARTNER_LOGOS.map((partner) => (
                <div
                  key={`b-${partner.id}`}
                  className="opacity-80 hover:opacity-100 transition-opacity duration-200 shrink-0"
                >
                  {partner.render()}
                </div>
              ))}
            </div>
          </div>

          {/* Right Smooth Edge Fade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-20 sm:w-32 z-10 bg-gradient-to-l from-white via-white/85 to-transparent dark:from-black dark:via-black/85 dark:to-transparent"
          />
        </div>
      </div>
    </section>
  )
}

