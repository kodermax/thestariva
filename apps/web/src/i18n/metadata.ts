import { routing } from "./routing";

export function localizedPath(locale: string, path = "") {
  return `/${locale}${path}`;
}

export function languageAlternates(path = "") {
  return {
    ...Object.fromEntries(
      routing.locales.map((locale) => [locale, localizedPath(locale, path)]),
    ),
    "x-default": localizedPath(routing.defaultLocale, path),
  };
}
