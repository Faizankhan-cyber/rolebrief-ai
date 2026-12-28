import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://rolebrief-ai-project.vercel.app"
).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/dashboard", "/login"],
      disallow: ["/api/", "/auth/", "/onboarding"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
