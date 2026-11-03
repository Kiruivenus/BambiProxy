"use client"

import React from "react"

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

// Small bare icons matching Image 3 design
function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function TelegramIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  )
}

function FacebookIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

function InstagramIcon({ className = "h-5 w-5" }: { className?: string }) {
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
      icon: <WhatsAppIcon className="h-5 w-5 text-[#25D366] dark:text-[#25D366] stroke-[2.2]" />,
      cardBg:
        "bg-[#EAF7EE] hover:bg-[#E2F4E7] border-[#D1F0D9] dark:bg-[#071E12] dark:hover:bg-[#0B2A19] dark:border-[#103D24]",
      buttonBg:
        "bg-[#D3F3DC] hover:bg-[#C2ECCF] text-[#15803D] dark:bg-[#133A24] dark:hover:bg-[#1B4E32] dark:text-[#86EFAC]",
    },
    {
      id: "telegram",
      title: "Telegram",
      description:
        "Join our official Telegram channel to receive updates, announcements and service information.",
      buttonText: "JOIN TELEGRAM",
      href: telegramTarget,
      icon: <TelegramIcon className="h-5 w-5 text-[#229ED9] dark:text-[#38BDF8] stroke-[2.2]" />,
      cardBg:
        "bg-[#EAF3FD] hover:bg-[#E0EFFC] border-[#CFE3FB] dark:bg-[#07182D] dark:hover:bg-[#0B213E] dark:border-[#102F59]",
      buttonBg:
        "bg-[#D4E8FC] hover:bg-[#C2DEF9] text-[#1D4ED8] dark:bg-[#13355E] dark:hover:bg-[#1A4579] dark:text-[#93C5FD]",
    },
    {
      id: "facebook",
      title: "Facebook",
      description:
        "Follow our official Facebook page for company updates, announcements and promotions.",
      buttonText: "VISIT FACEBOOK PAGE",
      href: facebookTarget,
      icon: <FacebookIcon className="h-5 w-5 text-[#1877F2] dark:text-[#60A5FA]" />,
      cardBg:
        "bg-[#EDF2FD] hover:bg-[#E3ECFB] border-[#D3DFFB] dark:bg-[#0B152B] dark:hover:bg-[#101E3C] dark:border-[#182B57]",
      buttonBg:
        "bg-[#DCE5FA] hover:bg-[#CBD7F7] text-[#1E40AF] dark:bg-[#172A59] dark:hover:bg-[#1F3775] dark:text-[#BFDBFE]",
    },
    {
      id: "instagram",
      title: "Instagram",
      description:
        "Follow our official Instagram profile for updates, promotions and business information.",
      buttonText: "FOLLOW INSTAGRAM",
      href: instagramTarget,
      icon: <InstagramIcon className="h-5 w-5 text-[#E4405F] dark:text-[#FB7185] stroke-[2.2]" />,
      cardBg:
        "bg-[#FDF0F4] hover:bg-[#FCE6EE] border-[#FCD6E3] dark:bg-[#220C1A] dark:hover:bg-[#2F1124] dark:border-[#4A1635]",
      buttonBg:
        "bg-[#F9D6E4] hover:bg-[#F5C2D7] text-[#BE123C] dark:bg-[#461432] dark:hover:bg-[#5D1B44] dark:text-[#FBCFE8]",
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full">
      {cards.map((card) => (
        <a
          key={card.id}
          href={card.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onCardClick?.(card.id)}
          className={`group rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 flex flex-col justify-between cursor-pointer select-none shadow-2xs hover:shadow-xs active:scale-[0.99] ${card.cardBg}`}
        >
          {/* Top: Bare small icon, Title, & Description matching Image 3 */}
          <div className="space-y-1.5">
            <div>{card.icon}</div>
            <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white tracking-tight">
              {card.title}
            </h4>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-slate-600 dark:text-zinc-300 font-normal">
              {card.description}
            </p>
          </div>

          {/* Bottom: Left-aligned small pill button matching Image 3 */}
          <div className="pt-3">
            <span
              className={`inline-block py-1 px-3 rounded-full text-[9px] sm:text-[10px] font-bold tracking-tight uppercase transition-all ${card.buttonBg}`}
            >
              {card.buttonText}
            </span>
          </div>
        </a>
      ))}
    </div>
  )
}
