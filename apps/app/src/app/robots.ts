import { APP_CONFIG } from "@thestariva/config";
import type { MetadataRoute } from "next";

const baseUrl = APP_CONFIG.url.replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  // Settings pages are intentionally NOT disallowed here: they carry a
  // noindex meta tag, and a robots.txt block would prevent crawlers from
  // ever seeing it.
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/*"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
