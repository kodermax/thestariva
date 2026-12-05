"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";

const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
};

export function LocaleSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  return (
    <label className="studio-locale-switcher">
      <Languages aria-hidden="true" />
      <select
        aria-label={t("label")}
        value={locale}
        onChange={(event) => {
          const nextLocale = event.target.value as Locale;
          if (nextLocale === locale) return;
          const href = `${pathname}${window.location.search}${window.location.hash}`;
          router.replace(href, { locale: nextLocale });
          onNavigate?.();
        }}
      >
        {routing.locales.map((localeOption) => (
          <option key={localeOption} value={localeOption}>
            {localeNames[localeOption]}
          </option>
        ))}
      </select>
    </label>
  );
}
