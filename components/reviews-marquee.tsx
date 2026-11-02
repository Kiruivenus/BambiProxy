"use client"

import type React from "react"
import { useState } from "react"

export interface ReviewCardItem {
  id: string
  name: string
  handle: string
  avatar: string
  fallbackColor: string
  quote: string
}

const LEFT_REVIEWS: ReviewCardItem[] = [
  {
    id: "carl",
    name: "Carl",
    handle: "@carlvellotti",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-sky-500 to-blue-600",
    quote:
      "Finally found affordable proxies that don't compromise on quality. Fast connections and their human support team knows what they're talking about. Been scaling my business easily with them.",
  },
  {
    id: "addina",
    name: "Addina",
    handle: "@byaddinaf",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-pink-500 to-rose-600",
    quote:
      "Pricing makes it super easy to grow. I began with a test run and now rely on Bambi Proxy daily. Residential proxies are reliable, M-Pesa checkout is instant, and support feels personal.",
  },
  {
    id: "andre",
    name: "Andre",
    handle: "Andre Albuquerque",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-emerald-500 to-teal-600",
    quote:
      "Working with Bambi Proxy has been profitable from day one. Bulk rates let my agency run multi-region campaigns smoothly while keeping costs predictable. Support is always available when needed.",
  },
  {
    id: "joelle",
    name: "Joelle",
    handle: "@joelleproxy",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-violet-500 to-indigo-600",
    quote:
      "The SOCKS5 authentication and Exclude Used Proxies filter save me hours every week. Their 24/7 support team helped me configure everything in minutes.",
  },
]

const CENTER_REVIEWS: ReviewCardItem[] = [
  {
    id: "david",
    name: "David",
    handle: "David Pereira",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-blue-500 to-indigo-600",
    quote:
      "Static ISP endpoints have been rock solid for our long-term storefront accounts. Clean residential ASN scores, fast throughput, and I never run into unexpected downtime issues.",
  },
  {
    id: "nolan",
    name: "Nolan Perkins",
    handle: "@_radnolan",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-indigo-500 to-purple-600",
    quote:
      "Switched from a much more expensive provider and couldn't be happier. Affordable pricing, lightning-fast residential IPs, and instant wallet delivery every single time.",
  },
  {
    id: "janus",
    name: "Janus Tiu",
    handle: "@janustiu",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-amber-500 to-orange-600",
    quote:
      "Their 24/7 support actually means 24/7 — tested it at 3AM and got human help immediately. Reliable connections and transparent refund & replacement tracking right inside the dashboard.",
  },
  {
    id: "kelvin",
    name: "Kelvin Mwangi",
    handle: "@kelvin_ops",
    avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-cyan-500 to-blue-600",
    quote:
      "Cheap doesn't mean low quality here. Amazing speeds, instant M-Pesa STK and Litecoin top-ups, and whenever I have questions real people answer within minutes. Perfect for data scraping.",
  },
]

const RIGHT_REVIEWS: ReviewCardItem[] = [
  {
    id: "sophia-carter",
    name: "Sophia Carter",
    handle: "@carter",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-cyan-500 to-sky-600",
    quote:
      "Low latency connections, huge global IP pool, and an intuitive dashboard with proxy notes and one-click export — exactly what my team needed.",
  },
  {
    id: "ethan",
    name: "Ethan Collins",
    handle: "@ethan.datahunter",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-rose-500 to-red-600",
    quote:
      "With affordable pricing and professional support, Bambi Proxy is a great choice for anyone needing privacy and efficient access to worldwide web resources.",
  },
  {
    id: "ari",
    name: "Ari",
    handle: "@mod_ari",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-amber-400 to-orange-500",
    quote:
      "Been in the proxy game for years and these guys offer the best reliability I've seen. Fast, clean residential IPs with real human support that actually solves problems.",
  },
  {
    id: "sophia-ui",
    name: "Sophia",
    handle: "@sophia_ui",
    avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&h=120&fit=crop&crop=faces&auto=format&q=80",
    fallbackColor: "from-blue-500 to-cyan-600",
    quote:
      "Facebook Marketplace listings stay live without checkpoints thanks to their clean residential pool, and the 3-hour replacement tracker in the dashboard makes management effortless.",
  },
]

const MOBILE_REVIEWS: ReviewCardItem[] = [
  CENTER_REVIEWS[2],
  RIGHT_REVIEWS[2],
  RIGHT_REVIEWS[3],
  LEFT_REVIEWS[0],
  CENTER_REVIEWS[0],
  RIGHT_REVIEWS[1],
  LEFT_REVIEWS[1],
  CENTER_REVIEWS[1],
]

function ReviewAvatar({
  src,
  name,
  fallbackColor,
}: {
  src: string
  name: string
  fallbackColor: string
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  if (imgFailed) {
    return (
      <div
        className={`h-11 w-11 rounded-full shrink-0 bg-gradient-to-br ${fallbackColor} text-white font-bold text-xs flex items-center justify-center`}
      >
        {initials}
      </div>
    )
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className="h-11 w-11 rounded-full object-cover shrink-0 border border-slate-200/80 dark:border-white/10"
    />
  )
}

function ReviewCard({ item }: { item: ReviewCardItem }) {
  return (
    <article className="rounded-2xl border border-slate-200 dark:border-[#1E2025] bg-white dark:bg-black p-6 sm:p-7 transition-colors duration-200 hover:border-slate-300 dark:hover:border-[#2F333D]">
      <div className="flex items-center gap-3.5">
        <ReviewAvatar src={item.avatar} name={item.name} fallbackColor={item.fallbackColor} />
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white leading-snug truncate">
            {item.name}
          </h3>
          <p className="text-[13px] text-slate-500 dark:text-[#8A8F98] leading-snug truncate mt-0.5">
            {item.handle}
          </p>
        </div>
      </div>

      <p className="mt-4 text-[14.5px] leading-[1.68] text-slate-600 dark:text-[#9CA3AF] font-normal">
        {item.quote}
      </p>
    </article>
  )
}

function MarqueeColumn({
  items,
  direction,
  durationSeconds,
  className = "",
}: {
  items: ReviewCardItem[]
  direction: "up" | "down"
  durationSeconds: number
  className?: string
}) {
  const [paused, setPaused] = useState(false)

  return (
    <div
      className={`reviews-column overflow-hidden h-full ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        className={direction === "up" ? "reviews-track-up" : "reviews-track-down"}
        style={
          {
            "--marquee-duration": `${durationSeconds}s`,
            animationPlayState: paused ? "paused" : "running",
          } as React.CSSProperties
        }
      >
        {/* Copy A */}
        <div className="flex flex-col gap-6 pb-6">
          {items.map((item) => (
            <ReviewCard key={`a-${item.id}`} item={item} />
          ))}
        </div>
        {/* Copy B (seamless duplicate for infinite vertical scroll) */}
        <div className="flex flex-col gap-6 pb-6" aria-hidden="true">
          {items.map((item) => (
            <ReviewCard key={`b-${item.id}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  )
}

interface ReviewsMarqueeSectionProps {
  heading?: string
  subheading?: string
  showBorderBottom?: boolean
}

export function ReviewsMarqueeSection({
  heading = "People love using Bambi Proxy",
  subheading,
  showBorderBottom = true,
}: ReviewsMarqueeSectionProps) {
  return (
    <section
      className={`py-20 sm:py-24 bg-white dark:bg-black text-slate-900 dark:text-white transition-colors ${
        showBorderBottom ? "border-b border-slate-200 dark:border-[#181D29]" : ""
      }`}
    >
      <div className="w-full max-w-7xl xl:max-w-[1536px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <h2 className="text-3xl sm:text-4xl md:text-[42px] font-bold tracking-tight text-slate-900 dark:text-white">
            {heading}
          </h2>
          {subheading && (
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-[#9CA3AF]">
              {subheading}
            </p>
          )}
        </div>

        <div className="relative h-[620px] sm:h-[680px] overflow-hidden">
          {/* Top fade mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28 z-10 bg-gradient-to-b from-white via-white/80 to-transparent dark:from-black dark:via-black/80 dark:to-transparent"
          />

          {/* Smartphone: Single auto-scrolling column */}
          <div className="h-full md:hidden">
            <MarqueeColumn items={MOBILE_REVIEWS} direction="up" durationSeconds={48} />
          </div>

          {/* Desktop / Tablet: 3 columns — Left UP, Center DOWN, Right UP, each pausing independently on pointer hover */}
          <div className="hidden md:grid md:grid-cols-3 gap-6 h-full">
            <MarqueeColumn items={LEFT_REVIEWS} direction="up" durationSeconds={36} />
            <MarqueeColumn items={CENTER_REVIEWS} direction="down" durationSeconds={40} />
            <MarqueeColumn items={RIGHT_REVIEWS} direction="up" durationSeconds={38} />
          </div>

          {/* Bottom fade mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-28 z-10 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-black dark:via-black/80 dark:to-transparent"
          />
        </div>
      </div>
    </section>
  )
}

