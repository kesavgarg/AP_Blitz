import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/thumb/"],
      disallow: ["/admin", "/workspace", "/student", "/api/", "/guide", "/welcome", "/setup-account", "/reset-password", "/verify-email"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
