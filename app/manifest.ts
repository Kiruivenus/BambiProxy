import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bambi Proxy - Premium Residential & Static ISP Proxies",
    short_name: "Bambi Proxy",
    description:
      "Enterprise-grade residential, static ISP, and Facebook Marketplace proxies with instant automated M-Pesa, Crypto, and wallet checkout.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#245BDB",
    icons: [
      {
        src: "/favicon.png",
        sizes: "any",
        type: "image/png",
      },
      {
        src: "/icon12.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  }
}

