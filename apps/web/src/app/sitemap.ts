import type { MetadataRoute } from "next";
import { SITE_URL } from "~/lib/site";
import { tutorials } from "./studio-tutorials";

/** Public, indexable routes only — `/dashboard` and `/login` are utility pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...["/privacy", "/terms"].map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...tutorials.map(({ slug }) => ({
      url: `${SITE_URL}/tutorials/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
