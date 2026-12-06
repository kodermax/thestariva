import { db } from "@thestariva/db";

import type { RawMasterclass } from "./masterclasses";

/**
 * Published masterclasses with aggregated lesson stats, for the public
 * catalog. Cached at the framework level — a fresh deploy or revalidate
 * picks up admin edits; the catalog is small and read-heavy.
 *
 * Cover URLs are canonical public URLs. New uploads live in Vercel Blob;
 * unmigrated imported rows may still point at the legacy CDN temporarily.
 */
export async function getPublishedMasterclasses(): Promise<RawMasterclass[]> {
  "use cache";

  const rows = await db.query.Masterclass.findMany({
    where: (mc, { eq }) => eq(mc.status, "published"),
    with: {
      lessons: {
        columns: { durationSec: true },
      },
    },
    orderBy: (mc, { asc }) => [asc(mc.sortOrder), asc(mc.createdAt)],
  });

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    description: row.description,
    level: row.level,
    priceCents: row.priceCents,
    currency: row.currency,
    featured: row.featured,
    coverUrl: row.coverUrl,
    boostyUrl: row.boostyUrl,
    materials: row.materials,
    translations: row.translations,
    lessonsCount: row.lessons.length,
    hasPdf: row.materialFiles.some(({ key }) =>
      key.toLowerCase().endsWith(".pdf"),
    ),
    durationSec: row.lessons.reduce(
      (total, lesson) => total + (lesson.durationSec ?? 0),
      0,
    ),
  }));
}

export async function getPublishedMasterclass(slug: string) {
  const catalog = await getPublishedMasterclasses();
  return catalog.find((mc) => mc.slug === slug) ?? null;
}
