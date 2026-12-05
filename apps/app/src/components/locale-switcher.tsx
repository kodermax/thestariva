"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@acme/ui";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { isAdminPathname } from "~/i18n/use-navigation-translations";

const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
};

export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  if (isAdminPathname(pathname)) return null;

  return (
    <Select
      value={locale}
      onValueChange={(value) => {
        router.replace(
          { pathname, query: window.location.search },
          { locale: value as Locale },
        );
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label={t("label")}
        className="bg-background"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {routing.locales.map((localeOption) => (
          <SelectItem key={localeOption} value={localeOption}>
            {localeNames[localeOption]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
