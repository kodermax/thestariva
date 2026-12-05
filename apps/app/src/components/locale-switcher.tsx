"use client";

import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@acme/ui";
import { ChevronDown, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";

const localeMeta: Record<
  Locale,
  { flag: string; nativeName: string; englishName: string }
> = {
  en: { flag: "🇬🇧", nativeName: "English", englishName: "English" },
  fr: { flag: "🇫🇷", nativeName: "Français", englishName: "French" },
  es: { flag: "🇪🇸", nativeName: "Español", englishName: "Spanish" },
};

export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  const current = localeMeta[locale];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("label")}
        className={cn(
          "group flex items-center gap-1.5 rounded-full border border-border/60",
          "bg-background/80 py-1.5 pr-2.5 pl-2 text-sm font-medium shadow-sm",
          "backdrop-blur-sm transition-colors",
          "hover:border-border hover:bg-accent hover:text-accent-foreground",
          "focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
          "data-popup-open:border-border data-popup-open:bg-accent",
        )}
      >
        <Globe className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
        <span aria-hidden className="text-base leading-none">
          {current.flag}
        </span>
        <span className="hidden sm:inline">{current.nativeName}</span>
        <span className="uppercase sm:hidden">{locale}</span>
        <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-popup-open:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="top"
        sideOffset={8}
        className="w-52 min-w-52"
      >
        <DropdownMenuLabel>{t("label")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(value) => {
            router.replace(
              { pathname, query: window.location.search },
              { locale: value as Locale },
            );
          }}
        >
          {routing.locales.map((localeOption) => {
            const meta = localeMeta[localeOption];
            const isActive = localeOption === locale;
            return (
              <DropdownMenuRadioItem
                key={localeOption}
                value={localeOption}
                className="py-2"
              >
                <span aria-hidden className="text-lg leading-none">
                  {meta.flag}
                </span>
                <span className="flex flex-col">
                  <span
                    className={cn("leading-tight", isActive && "font-medium")}
                  >
                    {meta.nativeName}
                  </span>
                  {meta.englishName !== meta.nativeName && (
                    <span className="text-xs text-muted-foreground leading-tight">
                      {meta.englishName}
                    </span>
                  )}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
