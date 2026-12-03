import { APP_CONFIG } from "@acme/config";
import type { MetadataRoute } from "next";
import { routing } from "~/i18n/routing";

const baseUrl = APP_CONFIG.url.replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  const privatePaths = routing.locales.flatMap((locale) => [
    `/${locale}/settings`,
    `/${locale}/settings/*`,
  ]);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [...privatePaths, "/api/*"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
