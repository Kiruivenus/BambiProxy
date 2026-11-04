import { MetadataRoute } from "next"
import { landingPagesData } from "@/lib/landing-pages-data"
import { blogPosts } from "@/lib/blog-posts"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://bambiproxy.com"

  // Core Pages
  const routes = [
    "",
    "/residential-proxies",
    "/static-isp-proxies",
    "/pricing",
    "/reviews",
    "/buy",
    "/buy-emails",
    "/docs",
    "/docs/faq",
    "/support",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/refund-policy",
    "/replacement-policy",
    "/acceptable-use",
    "/login",
    "/register",
    "/topup",
    "/blog",
    "/guides/getting-started",
    "/guides/smtp-setup",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? ("daily" as const) : ("weekly" as const),
    priority: route === "" ? 1.0 : route.includes("proxies") || route === "/pricing" || route === "/buy" ? 0.9 : 0.8,
  }))

  // Landing Product Pages
  const landingPages = Object.keys(landingPagesData).map((slug) => ({
    url: `${baseUrl}/${slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }))

  // Blog Articles Pages
  const blogRoutes = Object.keys(blogPosts).map((slug) => ({
    url: `${baseUrl}/blog/${slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }))

  return [...routes, ...landingPages, ...blogRoutes]
}
