"use client"

import React from "react"
import { ExternalLink } from "lucide-react"

export interface CommunityLinks {
  whatsapp?: string
  telegram?: string
  facebook?: string
  instagram?: string
}

interface ConnectWithBambiCardsProps {
  links?: CommunityLinks
  onCardClick?: (platform: string) => void
}

// 1. WhatsApp Official Icon
function WhatsAppIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

// 2. Telegram Official Icon
function TelegramIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  )
}

// 3. Facebook Official Icon
function FacebookIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

// 4. Instagram Official Icon
function InstagramIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

export function ConnectWithBambiCards({ links = {}, onCardClick }: ConnectWithBambiCardsProps) {
  const whatsappTarget = links.whatsapp || "https://chat.whatsapp.com/"
  const telegramTarget = links.telegram || "https://t.me/bambiproxy"
  const facebookTarget = links.facebook || "https://facebook.com/bambiproxy"
  const instagramTarget = links.instagram || "https://instagram.com/bambiproxy"

  const cards = [
    {
      id: "whatsapp",
      title: "WhatsApp",
      description:
        "Join our official WhatsApp group for announcements, updates, special offers and important information from BAMBI PROXY.",
      buttonText: "JOIN WHATSAPP GROUP",
      href: whatsappTarget,
      icon: <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7 stroke-[2.2]" />,
      // Light: soft mint green; Dark: refined emerald tint
      cardBg: "bg-[#EBF7F0] hover:bg-[#E3F4EA] border-[#D2ECD9] dark:bg-[#0A1D13] dark:hover:bg-[#0E271A] dark:border-[#15462D]",
      iconWrapper: "bg-white dark:bg-[#102B1D] text-[#16A34A] dark:text-[#4ADE80] shadow-xs",
      buttonBg: "bg-[#D2F2DC] hover:bg-[#C2ECCF] text-[#15803D] dark:bg-[#163B28] dark:hover:bg-[#1D4E35] dark:text-[#86EFAC]",
    },
    {
      id: "telegram",
      title: "Telegram",
      description:
        "Join our official Telegram channel to receive updates, announcements and service information.",
      buttonText: "JOIN TELEGRAM",
      href: telegramTarget,
      icon: <TelegramIcon className="h-6 w-6 sm:h-7 sm:w-7 stroke-[2.2]" />,
      // Light: soft ice blue; Dark: refined navy blue tint
      cardBg: "bg-[#EBF5FE] hover:bg-[#E2F0FD] border-[#D0E6FC] dark:bg-[#0A192D] dark:hover:bg-[#0E223D] dark:border-[#163864]",
      iconWrapper: "bg-white dark:bg-[#102542] text-[#2563EB] dark:text-[#60A5FA] shadow-xs",
      buttonBg: "bg-[#D4E8FC] hover:bg-[#C2DEF9] text-[#1D4ED8] dark:bg-[#16365F] dark:hover:bg-[#1D467D] dark:text-[#93C5FD]",
    },
    {
      id: "facebook",
      title: "Facebook",
      description:
        "Follow our official Facebook page for company updates, announcements and promotions.",
      buttonText: "VISIT FACEBOOK PAGE",
      href: facebookTarget,
      icon: <FacebookIcon className="h-6 w-6 sm:h-7 sm:w-7" />,
      // Light: soft periwinkle / lavender; Dark: refined royal tint
      cardBg: "bg-[#EEF2FD] hover:bg-[#E6ECFB] border-[#D4DDFB] dark:bg-[#0E162B] dark:hover:bg-[#131E39] dark:border-[#1F315D]",
      iconWrapper: "bg-white dark:bg-[#14203F] text-[#1D4ED8] dark:text-[#3B82F6] shadow-xs",
      buttonBg: "bg-[#DCE4FA] hover:bg-[#CAD6F7] text-[#1E3A8A] dark:bg-[#1B2B56] dark:hover:bg-[#233871] dark:text-[#BFDBFE]",
    },
    {
      id: "instagram",
      title: "Instagram",
      description:
        "Follow our official Instagram profile for updates, promotions and business information.",
      buttonText: "FOLLOW INSTAGRAM",
      href: instagramTarget,
      icon: <InstagramIcon className="h-6 w-6 sm:h-7 sm:w-7 stroke-[2.2]" />,
      // Light: soft strawberry pink; Dark: refined magenta tint
      cardBg: "bg-[#FDF0F4] hover:bg-[#FCE6EE] border-[#FBD7E4] dark:bg-[#240D1B] dark:hover:bg-[#301124] dark:border-[#521C3D]",
      iconWrapper: "bg-white dark:bg-[#38142B] text-[#E11D48] dark:text-[#FB7185] shadow-xs",
      buttonBg: "bg-[#F9D7E5] hover:bg-[#F5C5D9] text-[#9F1239] dark:bg-[#4D1B3A] dark:hover:bg-[#66244D] dark:text-[#FBCFE8]",
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 md:gap-5 w-full">
      {cards.map((card) => (
        <a
          key={card.id}
          href={card.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onCardClick?.(card.id)}
          className={`group rounded-2xl sm:rounded-3xl border p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between cursor-pointer select-none shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 ${card.cardBg}`}
        >
          {/* Top section: Platform Icon & Title */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div
                className={`h-11 w-11 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${card.iconWrapper}`}
              >
                {card.icon}
              </div>
              <ExternalLink className="h-4 w-4 opacity-30 group-hover:opacity-75 transition-opacity" />
            </div>

            <div className="space-y-1.5">
              <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {card.title}
              </h4>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-zinc-300 font-medium line-clamp-3">
                {card.description}
              </p>
            </div>
          </div>

          {/* Bottom section: Pill CTA Button */}
          <div className="pt-5 mt-auto">
            <div
              className={`w-full py-2.5 px-4 rounded-full text-center text-xs sm:text-[13px] font-extrabold tracking-wide uppercase transition-all shadow-xs group-hover:shadow-sm ${card.buttonBg}`}
            >
              {card.buttonText}
            </div>
          </div>
        </a>
      ))}
    </div>
  )
}

