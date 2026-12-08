import { db } from "@thestariva/db";

import type { RawMasterclass } from "./masterclasses";

type PublicMasterclassTranslation = NonNullable<
  RawMasterclass["translations"]["fr"]
>;

function publicMasterclassTranslation(
  translation: PublicMasterclassTranslation,
): PublicMasterclassTranslation {
  return {
    title: translation.title,
    subtitle: translation.subtitle,
    description: translation.description,
    whatYouLearn: translation.whatYouLearn,
    materials: translation.materials,
    briefOutro: translation.briefOutro,
  };
}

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
        columns: {
          title: true,
          description: true,
          sortOrder: true,
          free: true,
          durationSec: true,
          translations: true,
        },
      },
    },
    orderBy: (mc, { asc }) => [asc(mc.sortOrder), asc(mc.createdAt)],
  });

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    level: row.level,
    priceCents: row.priceCents,
    currency: row.currency,
    featured: row.featured,
    coverUrl: row.coverUrl,
    boostyUrl: row.boostyUrl,
    whatYouLearn: row.whatYouLearn,
    materials: row.materials,
    materialFiles: row.materialFiles,
    briefOutro: row.briefOutro,
    briefImageUrl: row.briefImageUrl,
    translations: {
      fr: row.translations.fr
        ? publicMasterclassTranslation(row.translations.fr)
        : undefined,
      es: row.translations.es
        ? publicMasterclassTranslation(row.translations.es)
        : undefined,
      ru: row.translations.ru
        ? publicMasterclassTranslation(row.translations.ru)
        : undefined,
      de: row.translations.de
        ? publicMasterclassTranslation(row.translations.de)
        : undefined,
    },
    lessons: [...row.lessons]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((lesson) => ({
        title: lesson.title,
        description: lesson.description,
        sortOrder: lesson.sortOrder,
        free: lesson.free,
        durationSec: lesson.durationSec,
        translations: lesson.translations,
      })),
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
