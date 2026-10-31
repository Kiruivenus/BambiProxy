import type React from "react"
import type { Metadata, Viewport } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "@/components/theme-provider"
import { getPlatformSettings } from "@/app/admin/platform-actions"
import { BrandingProvider } from "@/lib/use-branding"
import { JsonLd } from "@/components/json-ld"
import "./globals.css"

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPlatformSettings()
  const name = settings.companyName || "BAMBI PROXY"
  const logoUrl = settings.companyLogoUrl
  const ogImageUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://bambiproxy.com"}/og-image.png`

  const icons: Metadata["icons"] = logoUrl
    ? {
        icon: [{ url: logoUrl }, { url: logoUrl, type: "image/png" }],
        shortcut: logoUrl,
        apple: logoUrl,
      }
    : {
        icon: [
          { url: "/favicon.png" },
          { url: "/icon.png", type: "image/png" },
        ],
        shortcut: "/favicon.png",
        apple: "/apple-touch-icon.png",
      }

  return {
    title: {
      default: `${name} | Premium Residential & Static ISP Proxies`,
      template: `%s | ${name}`,
    },
    description:
      "BAMBI PROXY delivers enterprise-grade residential and static ISP proxies with flexible geographic targeting, instant automated delivery, 99.9% network reliability, and automated M-Pesa payments.",
    keywords: [
      "bambi proxy",
      "bambiproxy",
      "bambiproxy.com",
      "bambi proxy kenya",
      "residential proxies",
      "static isp proxies",
      "isp proxies",
      "buy proxies",
      "buy proxies kenya",
      "mpesa proxies",
      "buy proxies with mpesa",
      "socks5 proxy",
      "http proxy",
      "anonymous proxy",
      "web scraping proxies",
      "secure proxies",
      name
    ],
    authors: [{ name: `${name} Team` }],
    creator: name,
    publisher: name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_APP_URL || "https://bambiproxy.com"
    ),
    alternates: { canonical: "/" },
    openGraph: {
      title: `${name} | Premium Residential & Static ISP Proxies`,
      description:
        "High-performance residential and dedicated ISP proxies with automated M-Pesa checkout, instant activation, and 99.9% uptime.",
      url: "https://bambiproxy.com",
      siteName: name,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${name} Premium Proxies`,
        },
      ],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} | Premium Residential & Static ISP Proxies`,
      description:
        "Enterprise-grade residential and static ISP proxies. Instant delivery via M-Pesa.",
      images: [ogImageUrl],
    },
    icons,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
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
    companyName: settings.companyName || "BAMBI PROXY",
    companyLogoUrl: settings.companyLogoUrl || "",
  }

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://bambiproxy.com/#organization",
    "name": branding.companyName,
    "url": "https://bambiproxy.com",
    "logo": branding.companyLogoUrl || "https://bambiproxy.com/favicon.png",
    "sameAs": [
      "https://t.me/bambiproxy"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer support",
      "email": "support@bambiproxy.com"
    }
  }

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": "https://bambiproxy.com/#localbusiness",
    "name": branding.companyName,
    "image": "https://bambiproxy.com/og-image.png",
    "priceRange": "$$",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Nairobi",
      "addressCountry": "KE"
    },
    "paymentAccepted": ["M-Pesa", "Litecoin", "Wallet Balance"]
  }

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "url": "https://bambiproxy.com",
    "name": branding.companyName,
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${plusJakartaSans.variable} font-sans antialiased bg-white dark:bg-black text-slate-900 dark:text-white selection:bg-[#245BDB]/30 selection:text-white`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <BrandingProvider initialBranding={branding}>
            <JsonLd data={[organizationSchema, localBusinessSchema, websiteSchema]} />
            {children}
            <Toaster />
            <Analytics />
          </BrandingProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
