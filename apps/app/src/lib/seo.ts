import { APP_CONFIG } from "@acme/config";
import type { Metadata } from "next";
import { routing } from "~/i18n/routing";

export const baseUrl = APP_CONFIG.url.replace(/\/$/, "");

/** OpenGraph locale codes (language_TERRITORY) for each app locale. */
const ogLocales: Record<string, string> = {
  en: "en_US",
  fr: "fr_FR",
  es: "es_ES",
};

function localizedPath(locale: string, path: string) {
  return `/${locale}${path}`;
}

/**
 * hreflang map for a path: every locale plus x-default pointing at the
 * default locale.
 */
function languageAlternates(path: string) {
  return Object.fromEntries([
    ...routing.locales.map((locale) => [locale, localizedPath(locale, path)]),
    ["x-default", localizedPath(routing.defaultLocale, path)],
  ]);
}

/**
 * Build fully-localized metadata for a public page: canonical URL, hreflang
 * alternates, Open Graph and Twitter cards.
 */
export function buildMetadata({
  locale,
  path,
  title,
  description,
  keywords,
  noIndex = false,
}: {
  locale: string;
  /** Locale-independent pathname, e.g. "" for the home page. */
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  /** True for private/utility pages (auth, dashboard). */
  noIndex?: boolean;
}): Metadata {
  const alternateLocales = routing.locales
    .filter((l) => l !== locale)
    .map((l) => ogLocales[l] ?? l);

  return {
    description,
    // Only set keywords when a page passes its own list — an explicit
    // `undefined` would otherwise override the localized layout keywords.
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: localizedPath(locale, path),
      languages: languageAlternates(path),
    },
    robots: noIndex
      ? { index: false, follow: false, googleBot: { index: false } }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      title,
      description,
      url: localizedPath(locale, path),
      siteName: APP_CONFIG.name,
      locale: ogLocales[locale] ?? locale,
      alternateLocale: alternateLocales,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
