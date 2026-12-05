import { APP_CONFIG } from "@thestariva/config";
import type { MetadataRoute } from "next";
import { routing } from "~/i18n/routing";

const baseUrl = APP_CONFIG.url.replace(/\/$/, "");

/**
 * Public, indexable routes (auth and dashboard pages are noindex and
 * intentionally excluded).
 *
 * Empty until a public landing page ships: the current root redirects
 * unauthenticated visitors to the (noindex) login page, so it must not
 * appear in the sitemap. Add "" here once the home page is public.
 */
const publicRoutes: string[] = [];

function localizedUrl(locale: string, path: string) {
  return `${baseUrl}/${locale}${path}`;
}

function languageAlternates(path: string) {
  return Object.fromEntries([
    ...routing.locales.map((locale) => [locale, localizedUrl(locale, path)]),
    ["x-default", localizedUrl(routing.defaultLocale, path)],
  ]);
}

export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: localizedUrl(locale, path),
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.8,
      alternates: {
        languages: languageAlternates(path),
      },
    })),
  );
}
