import { notFound } from "next/navigation";

/**
 * Catch-all: unmatched URLs inside a locale (e.g. /fr/quelque-chose) render
 * the localized `[locale]/not-found.tsx` instead of the English-only
 * global-not-found page, which remains as the fallback for non-localized
 * paths.
 */
export default function CatchAllPage() {
  notFound();
}
