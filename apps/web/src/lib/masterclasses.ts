import type { Locale } from "~/i18n/routing";

export type MasterclassLevel = "beginner" | "intermediate" | "advanced";

/**
 * One published masterclass as read from the database, before localization.
 * Plain serializable data — safe to pass through cache and RSC boundaries.
 */
export interface RawMasterclass {
  slug: string;
  title: string;
  description: string;
  level: MasterclassLevel;
  priceCents: number;
  currency: string;
  featured: boolean;
  coverUrl: string | null;
  boostyUrl: string | null;
  materials: string[];
  translations: Partial<
    Record<
      "fr" | "es",
      { title?: string; description?: string; materials?: string[] }
    >
  >;
  lessonsCount: number;
  hasPdf: boolean;
  /** Total duration of all lessons, seconds. */
  durationSec: number;
}

/** Masterclass view model with all copy resolved for one locale. */
export interface CatalogMasterclass {
  slug: string;
  title: string;
  description: string;
  level: MasterclassLevel;
  priceCents: number;
  currency: string;
  featured: boolean;
  coverUrl: string | null;
  boostyUrl: string | null;
  /** First line of the materials list — shown as the "cord" fact. */
  material: string;
  lessonsCount: number;
  hasPdf: boolean;
  durationSec: number;
}

/** English is the base; fr/es fields fall back to it when untranslated. */
export function localizeMasterclass(
  raw: RawMasterclass,
  locale: Locale,
): CatalogMasterclass {
  const translation =
    locale === "en" ? undefined : raw.translations[locale as "fr" | "es"];
  const materials = translation?.materials?.length
    ? translation.materials
    : raw.materials;
  return {
    slug: raw.slug,
    title: translation?.title ?? raw.title,
    description: translation?.description ?? raw.description,
    level: raw.level,
    priceCents: raw.priceCents,
    currency: raw.currency,
    featured: raw.featured,
    coverUrl: raw.coverUrl,
    boostyUrl: raw.boostyUrl,
    material: materials[0] ?? "",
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

/** `5400` → "1h 30m", `960` → "16m". */
export function formatDuration(totalSec: number): string {
  const minutes = Math.round(totalSec / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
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
