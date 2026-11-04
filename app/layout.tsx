import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "@/components/theme-provider"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { BrandingProvider } from "@/lib/use-branding"
import { JsonLd } from "@/components/json-ld"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPlatformSettings()
  const name = settings.companyName || "Bambi Proxy"
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://bambiproxy.com"
  const ogImageUrl = `${siteUrl}/og-image.png`

  const icons: Metadata["icons"] = {
    icon: [
      { url: "/favicon.png" },
      { url: "/icon12.png", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: "/apple-touch-icon.png",
  }

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${name}™ | #1 Best Residential, ISP & Facebook Marketplace Proxies`,
      template: `%s | ${name}™`,
    },
    description:
      "Bambi Proxy is the #1 proxy provider for elite Residential, Static ISP, and Facebook Marketplace Proxies. Buy proxies instantly with automated M-Pesa, crypto & wallet checkout. 99.9% uptime, 0% ban rate, dedicated ASN pools across USA, UK, Canada, Kenya & 195+ countries.",
    keywords: [
      "bambi proxy",
      "bambiproxy",
      "bambiproxy.com",
      "bambi proxy kenya",
      "bambi proxy login",
      "bambi proxy dashboard",
      "facebook marketplace proxies",
      "facebook marketplace proxy",
      "buy facebook proxies",
      "fb marketplace proxy kenya",
      "residential proxies",
      "residential proxies kenya",
      "static isp proxies",
      "isp proxies",
      "dedicated isp proxies",
      "mobile proxies",
      "buy proxies",
      "buy proxies kenya",
      "buy proxies with mpesa",
      "mpesa proxies",
      "mpesa proxy provider",
      "best proxy provider in kenya",
      "cheap proxies kenya",
      "socks5 proxy",
      "http proxy",
      "anonymous proxy",
      "web scraping proxies",
      "secure proxies",
      "private proxies",
      "clean residential proxies",
      "undetectable proxies",
      name,
    ],
    authors: [{ name: `${name} Engineering Team`, url: siteUrl }],
    creator: name,
    publisher: name,
    category: "technology",
    classification: "Proxy Services & Internet Security",
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: `${name}™ | #1 Best Residential, ISP & Facebook Marketplace Proxies`,
      description:
        "High-performance residential, dedicated static ISP, and Facebook Marketplace proxies with automated M-Pesa checkout, instant activation, and 99.9% uptime SLA.",
      url: siteUrl,
      siteName: `${name} Network`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${name} Premium Residential & Static ISP Proxies`,
          type: "image/png",
        },
      ],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${name}™ | #1 Best Residential, ISP & Facebook Marketplace Proxies`,
      description:
        "Enterprise-grade residential, static ISP, and Facebook Marketplace proxies. Instant automated delivery via M-Pesa and Crypto.",
      images: [ogImageUrl],
      creator: "@bambiproxy",
      site: "@bambiproxy",
    },
    icons,
    manifest: "/manifest.webmanifest",
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "googlee827a5d933390234",
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
      other: {
        "msvalidate.01": [process.env.NEXT_PUBLIC_BING_VERIFICATION || "BAMBI_PROXY_BING_VERIFICATION"],
      },
    },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const settings = await getPlatformSettings()
  const branding = {
    companyName: settings.companyName || "Bambi Proxy",
    companyLogoUrl: "/logo-light.png",
  }

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://bambiproxy.com/#organization",
    name: branding.companyName,
    alternateName: ["BambiProxy", "Bambi Proxy Network"],
    url: "https://bambiproxy.com",
    logo: "https://bambiproxy.com/logo-light.png",
    sameAs: [
      settings.telegramChannelUrl || "https://t.me/bambiproxy",
      settings.whatsappGroupUrl || "https://chat.whatsapp.com/",
      settings.facebookPageUrl || "https://facebook.com/bambiproxy",
      settings.instagramProfileUrl || "https://instagram.com/bambiproxy",
    ].filter(Boolean),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "support@bambiproxy.com",
      availableLanguage: ["English", "Swahili"],
      hoursAvailable: "Mo-Su 00:00-24:00",
    },
  }

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://bambiproxy.com/#website",
    url: "https://bambiproxy.com",
    name: branding.companyName,
    description: "Enterprise-grade residential, static ISP, and Facebook Marketplace proxies with automated M-Pesa checkout.",
    publisher: {
      "@id": "https://bambiproxy.com/#organization",
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://bambiproxy.com/buy?search={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  }

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": "https://bambiproxy.com/#product",
    name: `${branding.companyName} Proxy Network`,
    description:
      "Enterprise-grade residential, static ISP, and Facebook Marketplace proxy solutions with automated M-Pesa checkout, 99.9% uptime SLA, and instant credential provisioning.",
    image: "https://bambiproxy.com/og-image.png",
    brand: {
      "@id": "https://bambiproxy.com/#organization",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.9",
      reviewCount: "1480",
      bestRating: "5",
      worstRating: "1",
    },
    offers: {
      "@type": "AggregateOffer",
      lowPrice: "0.69",
      highPrice: "50.00",
      priceCurrency: "USD",
      offerCount: "100",
      availability: "https://schema.org/InStock",
      seller: {
        "@id": "https://bambiproxy.com/#organization",
      },
    },
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": "https://bambiproxy.com/#faq",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is Bambi Proxy?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Bambi Proxy is the leading proxy provider in Kenya and worldwide, delivering clean Residential, dedicated Static ISP, and Facebook Marketplace proxies with automated instant M-Pesa and crypto provisioning.",
        },
      },
      {
        "@type": "Question",
        name: "How do I buy proxies with M-Pesa?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Select your desired proxy duration or package, choose M-Pesa STK push, enter your phone number, and enter your PIN. Your proxy endpoints (IP:Port:Username:Password) appear instantly on your live dashboard.",
        },
      },
      {
        "@type": "Question",
        name: "What are Facebook Marketplace Proxies?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Facebook Marketplace proxies are clean, highly reputable residential IP endpoints specifically reserved for Facebook accounts to eliminate checkpoints, shadowbans, and account restrictions.",
        },
      },
      {
        "@type": "Question",
        name: "Are Bambi Proxy residential proxies private and dedicated?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, all Bambi Proxy Residential and Static ISP proxies are strictly private and dedicated to a single customer, ensuring 100% individual bandwidth and zero IP overlap.",
        },
      },
      {
        "@type": "Question",
        name: "What protocols does Bambi Proxy support?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Bambi Proxy endpoints support both HTTP, HTTPS, and SOCKS5 dual-stack protocols, making them compatible with all browsers, bots, anti-detect tools, and scraper scripts.",
        },
      },
    ],
  }

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": "https://bambiproxy.com/#localbusiness",
    name: branding.companyName,
    image: "https://bambiproxy.com/og-image.png",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Nairobi",
      addressCountry: "KE",
    },
    paymentAccepted: ["M-Pesa", "Litecoin", "Cryptocurrency", "Wallet Balance"],
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-white dark:bg-black text-slate-900 dark:text-white selection:bg-[#245BDB]/30 selection:text-white`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <BrandingProvider initialBranding={branding}>
            <JsonLd
              data={[
                organizationSchema,
                websiteSchema,
                productSchema,
                faqSchema,
                localBusinessSchema,
              ]}
            />
            {children}
            <Toaster />
            <Analytics />
          </BrandingProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
