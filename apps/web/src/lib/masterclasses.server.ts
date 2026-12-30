import { db, sql } from "@thestariva/db";

import type { Locale } from "~/i18n/routing";
import type { RawMasterclass } from "./masterclasses";

type TranslationLocale = "fr" | "es" | "ru" | "de";

type PublicMasterclassTranslation = NonNullable<
  RawMasterclass["translations"]["fr"]
>;

type PublicLessonTranslation = NonNullable<
  RawMasterclass["lessons"][number]["translations"]["fr"]
>;

type LessonQueryRow = {
  title: string;
  description: string;
  sortOrder: number;
  free: boolean;
  durationSec: number | null;
  translation: unknown;
};

type MasterclassQueryRow = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: RawMasterclass["level"];
  priceCents: number;
  currency: string;
  featured: boolean;
  coverUrl: string | null;
  boostyUrl: string | null;
  whatYouLearn: unknown;
  materials: unknown;
  materialFiles: unknown;
  briefOutro: string;
  briefImageUrl: string | null;
  translation: unknown;
  lessons: unknown;
};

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

function jsonValue<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

function translationRecord<TTranslation extends object>(
  translation: TTranslation | null,
  locale: Locale,
): Partial<Record<TranslationLocale, TTranslation>> {
  if (locale === "en" || !translation) return {};
  return { [locale]: translation } as Partial<
    Record<TranslationLocale, TTranslation>
  >;
}

/**
 * Published masterclasses with aggregated lesson stats, for the public
 * catalog. Cached per locale at the framework level — a fresh deploy or
 * revalidate picks up admin edits; the catalog is small and read-heavy.
 *
 * Only the requested translation is selected. Besides being smaller work for
 * Postgres, this keeps the serialized result compact instead of multiplying
 * every text field by the number of supported locales.
 *
 * Cover URLs are canonical public URLs. New uploads live in Vercel Blob;
 * unmigrated imported rows may still point at the legacy CDN temporarily.
 */
export async function getPublishedMasterclasses(
  locale: Locale,
): Promise<RawMasterclass[]> {
  "use cache";

  const result = (await db.execute(sql`
    select
      mc.slug,
      mc.title,
      mc.subtitle,
      mc.description,
      mc.level,
      mc.price_cents as "priceCents",
      mc.currency,
      mc.featured,
      mc.cover_url as "coverUrl",
      mc.boosty_url as "boostyUrl",
      mc.what_you_learn as "whatYouLearn",
      mc.materials,
      mc.material_files as "materialFiles",
      mc.brief_outro as "briefOutro",
      mc.brief_image_url as "briefImageUrl",
      mc.translations -> ${locale} as translation,
      x.data as lessons
    from masterclasses mc
    left join lateral (
      select coalesce(
        json_agg(
          json_build_object(
            'title', l.title,
            'description', l.description,
            'sortOrder', l.sort_order,
            'free', l.free,
            'durationSec', l.duration_sec,
            'translation', l.translations -> ${locale}
          ) order by l.sort_order
        ),
        '[]'::json
      ) as data
      from lessons l
      where l.masterclass_id = mc.id
    ) x on true
    where mc.status = ${"published"}
    order by mc.sort_order asc, mc.created_at asc
  `)) as { rows: MasterclassQueryRow[] };

  return result.rows.map((row) => {
    const translation = jsonValue<PublicMasterclassTranslation | null>(
      row.translation,
    );
    const lessons = jsonValue<LessonQueryRow[]>(row.lessons);

    return {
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
      whatYouLearn: jsonValue<string[]>(row.whatYouLearn),
      materials: jsonValue<string[]>(row.materials),
      materialFiles: jsonValue<RawMasterclass["materialFiles"]>(
        row.materialFiles,
      ),
      briefOutro: row.briefOutro,
      briefImageUrl: row.briefImageUrl,
      translations: translationRecord(
        translation ? publicMasterclassTranslation(translation) : null,
        locale,
      ),
      lessons: [...lessons]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((lesson) => ({
          title: lesson.title,
          description: lesson.description,
          sortOrder: lesson.sortOrder,
          free: lesson.free,
          durationSec: lesson.durationSec,
          translations: translationRecord(
            jsonValue<PublicLessonTranslation | null>(lesson.translation),
            locale,
          ),
        })),
      lessonsCount: lessons.length,
      hasPdf: jsonValue<RawMasterclass["materialFiles"]>(
        row.materialFiles,
      ).some(({ key }) => key.toLowerCase().endsWith(".pdf")),
      durationSec: lessons.reduce(
        (total, lesson) => total + (lesson.durationSec ?? 0),
        0,
      ),
    };
  });
}

export async function getPublishedMasterclass(slug: string, locale: Locale) {
  const catalog = await getPublishedMasterclasses(locale);
  return catalog.find((mc) => mc.slug === slug) ?? null;
}
