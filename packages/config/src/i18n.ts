/** Locales used by the public product and transactional emails. */
export const emailLocales = ["en", "fr", "es", "ru", "de"] as const;

export type EmailLocale = (typeof emailLocales)[number];

/** Matches exact tags (`fr`) and region tags (`fr-CA`) to a supported locale. */
export function normalizeEmailLocale(
  value: string | null | undefined,
): EmailLocale | undefined {
  if (!value) return;
  const language = value.trim().toLowerCase().replace("_", "-").split("-")[0];
  return emailLocales.find((locale) => locale === language);
}

/** Parses an Accept-Language header into locale candidates, best first. */
export function emailLocalesFromAcceptLanguage(
  header: string | null | undefined,
): string[] {
  if (!header) return [];

  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const qualityParam = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = Number(qualityParam?.slice(2));
      return {
        tag: tag.trim(),
        quality: Number.isFinite(quality) ? quality : 1,
        index,
      };
    })
    .filter(({ tag, quality }) => tag.length > 0 && quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map(({ tag }) => tag);
}

/** First supported locale wins; English is the product-wide fallback. */
export function resolveEmailLocale(
  ...candidates: Array<string | null | undefined>
): EmailLocale {
  for (const candidate of candidates) {
    const locale = normalizeEmailLocale(candidate);
    if (locale) return locale;
  }
  return "en";
}
