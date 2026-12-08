import type { Locale } from "~/i18n/routing";

type MasterclassLevel = "beginner" | "intermediate" | "advanced";

type TranslationLocale = "fr" | "es" | "ru" | "de";

interface MasterclassTranslationFields {
  title?: string;
  subtitle?: string;
  description?: string;
  whatYouLearn?: string[];
  materials?: string[];
  briefOutro?: string;
}

interface LessonTranslationFields {
  title?: string;
  description?: string;
}

interface RawLesson {
  title: string;
  description: string;
  sortOrder: number;
  free: boolean;
  durationSec: number | null;
  translations: Partial<Record<TranslationLocale, LessonTranslationFields>>;
}

interface LocalizedLesson {
  title: string;
  description: string;
  free: boolean;
  durationSec: number | null;
}

/**
 * One published masterclass as read from the database, before localization.
 * Plain serializable data — safe to pass through cache and RSC boundaries.
 */
export interface RawMasterclass {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: MasterclassLevel;
  priceCents: number;
  currency: string;
  featured: boolean;
  coverUrl: string | null;
  boostyUrl: string | null;
  whatYouLearn: string[];
  materials: string[];
  materialFiles: { key: string; label: string }[];
  briefOutro: string;
  briefImageUrl: string | null;
  translations: Partial<
    Record<TranslationLocale, MasterclassTranslationFields>
  >;
  lessons: RawLesson[];
  lessonsCount: number;
  hasPdf: boolean;
  /** Total duration of all lessons, seconds. */
  durationSec: number;
}

/** Masterclass view model with all copy resolved for one locale. */
export interface CatalogMasterclass {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: MasterclassLevel;
  priceCents: number;
  currency: string;
  featured: boolean;
  coverUrl: string | null;
  boostyUrl: string | null;
  /** First line of the materials list — shown as the "cord" fact. */
  material: string;
  whatYouLearn: string[];
  materials: string[];
  materialFiles: { key: string; label: string }[];
  briefOutro: string;
  briefImageUrl: string | null;
  lessons: LocalizedLesson[];
  lessonsCount: number;
  hasPdf: boolean;
  durationSec: number;
}

/** English is the base; fr/es fields fall back to it when untranslated. */
export function localizeMasterclass(
  raw: RawMasterclass,
  locale: Locale,
): CatalogMasterclass {
  const translationLocale = locale as TranslationLocale;
  const translation =
    locale === "en" ? undefined : raw.translations[translationLocale];
  const materials = translation?.materials?.length
    ? translation.materials
    : raw.materials;
  const whatYouLearn = translation?.whatYouLearn?.length
    ? translation.whatYouLearn
    : raw.whatYouLearn;
  return {
    slug: raw.slug,
    title: translation?.title ?? raw.title,
    subtitle: translation?.subtitle ?? raw.subtitle,
    description: translation?.description ?? raw.description,
    level: raw.level,
    priceCents: raw.priceCents,
    currency: raw.currency,
    featured: raw.featured,
    coverUrl: raw.coverUrl,
    boostyUrl: raw.boostyUrl,
    material: materials[0] ?? "",
    whatYouLearn,
    materials,
    materialFiles: raw.materialFiles,
    briefOutro: translation?.briefOutro ?? raw.briefOutro,
    briefImageUrl: raw.briefImageUrl,
    lessons: raw.lessons.map((lesson) => {
      const lessonTranslation =
        locale === "en" ? undefined : lesson.translations[translationLocale];
      return {
        title: lessonTranslation?.title ?? lesson.title,
        description: lessonTranslation?.description ?? lesson.description,
        free: lesson.free,
        durationSec: lesson.durationSec,
      };
    }),
    lessonsCount: raw.lessonsCount,
    hasPdf: raw.hasPdf,
    durationSec: raw.durationSec,
  };
}

export function localizeCatalog(
  raws: RawMasterclass[],
  locale: Locale,
): CatalogMasterclass[] {
  return raws.map((raw) => localizeMasterclass(raw, locale));
}

function formatDurationUnit(
  value: number,
  unit: "hour" | "minute",
  locale: string,
): string {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "narrow",
  }).format(value);
}

/** `5400` → "1h 30m" in English, localized units in other locales. */
export function formatDuration(totalSec: number, locale = "en"): string {
  const minutes = Math.round(totalSec / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return formatDurationUnit(rest, "minute", locale);
  const hourLabel = formatDurationUnit(hours, "hour", locale);
  return rest === 0
    ? hourLabel
    : `${hourLabel} ${formatDurationUnit(rest, "minute", locale)}`;
}

/** Formats a cent-denominated price in its ISO currency for one locale. */
export function formatPrice(
  priceCents: number,
  currency: string,
  locale: string,
): string {
  const fractionDigits = priceCents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(priceCents / 100);
}
