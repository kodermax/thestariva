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
import { Check, ChevronDown } from "lucide-react";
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

function FlagTile({ flag, size }: { flag: string; size: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-muted",
        "ring-1 ring-foreground/10 ring-inset shadow-[0_1px_2px_rgb(0_0_0/0.06)]",
        size === "sm" ? "size-6 text-sm" : "size-9 text-xl",
      )}
    >
      {flag}
    </span>
  );
}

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
          "group flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5",
          "border border-border/70 bg-background/85 shadow-md",
          "shadow-foreground/[0.04] backdrop-blur-md",
          "text-sm font-medium transition-all duration-200",
          "hover:-translate-y-px hover:border-border hover:shadow-lg",
          "hover:shadow-foreground/[0.08]",
          "focus-visible:outline-2 focus-visible:outline-ring",
          "focus-visible:outline-offset-2",
          "data-popup-open:border-border data-popup-open:bg-background",
          "data-popup-open:shadow-lg",
        )}
      >
        <span className="flex items-center justify-center rounded-full bg-muted p-1 ring-1 ring-foreground/10 ring-inset">
          <span aria-hidden className="text-sm leading-none">
            {current.flag}
          </span>
        </span>
        <span className="hidden sm:inline">{current.nativeName}</span>
        <span className="text-xs uppercase sm:hidden">{locale}</span>
        <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-300 ease-out group-data-popup-open:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="top"
        sideOffset={10}
        className="w-60 min-w-60 rounded-xl p-1.5 shadow-xl shadow-foreground/[0.08]"
      >
        <DropdownMenuLabel className="px-2.5 pt-2 pb-1">
          {t("label")}
        </DropdownMenuLabel>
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
                className={cn(
                  "cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5",
                  "transition-colors duration-150",
                  "[&_[data-slot=dropdown-menu-radio-item-indicator]]:hidden",
                  isActive && "bg-accent/70",
                )}
              >
                <FlagTile flag={meta.flag} size="md" />
                <span className="flex flex-1 flex-col">
                  <span
                    className={cn("leading-tight", isActive && "font-semibold")}
                  >
                    {meta.nativeName}
                  </span>
                  {meta.englishName !== meta.nativeName && (
                    <span className="text-xs text-muted-foreground leading-tight">
                      {meta.englishName}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full",
                    "transition-all duration-200",
                    isActive
                      ? "scale-100 bg-primary text-primary-foreground opacity-100"
                      : "scale-75 opacity-0",
                  )}
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
