import type { MetadataRoute } from "next";
import { localizedPath } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";
import { getPublishedMasterclasses } from "~/lib/masterclasses.server";
import { SITE_URL } from "~/lib/site";

/** Public, indexable routes only — `/dashboard` and `/login` are utility pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const masterclasses = await getPublishedMasterclasses("en");
  return routing.locales.flatMap((locale) => [
    {
      url: `${SITE_URL}${localizedPath(locale)}`,
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    ...["/privacy", "/terms"].map((path) => ({
      url: `${SITE_URL}${localizedPath(locale, path)}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...masterclasses.map(({ slug }) => ({
      url: `${SITE_URL}${localizedPath(locale, `/tutorials/${slug}`)}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ]);
}
