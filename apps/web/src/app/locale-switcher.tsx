"use client";

import { cn } from "@thestariva/ui";
import { Check, ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";

const localeMeta: Record<Locale, { nativeName: string; englishName: string }> =
  {
    en: { nativeName: "English", englishName: "English" },
    fr: { nativeName: "Français", englishName: "French" },
    es: { nativeName: "Español", englishName: "Spanish" },
    ru: { nativeName: "Русский", englishName: "Russian" },
    de: { nativeName: "Deutsch", englishName: "German" },
  };

/*
 * Inline SVG flags: emoji flags don't render on Windows (they fall back to
 * plain "GB"/"FR" letters), so we draw them. Simplified but recognizable.
 */
function Flag({ locale }: { locale: Locale }) {
  if (locale === "fr") {
    return (
      <svg viewBox="0 0 24 18" aria-hidden="true">
        <rect width="8" height="18" fill="#0055a4" />
        <rect x="8" width="8" height="18" fill="#f5f3ee" />
        <rect x="16" width="8" height="18" fill="#ef4135" />
      </svg>
    );
  }
  if (locale === "es") {
    return (
      <svg viewBox="0 0 24 18" aria-hidden="true">
        <rect width="24" height="18" fill="#aa151b" />
        <rect y="4.5" width="24" height="9" fill="#f1bf00" />
      </svg>
    );
  }
  if (locale === "ru") {
    return (
      <svg viewBox="0 0 24 18" aria-hidden="true">
        <rect width="24" height="18" fill="#f5f3ee" />
        <rect y="6" width="24" height="6" fill="#0039a6" />
        <rect y="12" width="24" height="6" fill="#d52b1e" />
      </svg>
    );
  }
  if (locale === "de") {
    return (
      <svg viewBox="0 0 24 18" aria-hidden="true">
        <rect width="24" height="18" fill="#241f21" />
        <rect y="6" width="24" height="6" fill="#dd0000" />
        <rect y="12" width="24" height="6" fill="#ffce00" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 18" aria-hidden="true">
      <rect width="24" height="18" fill="#012169" />
      <path d="M0 0l24 18M24 0L0 18" stroke="#f5f3ee" strokeWidth="3.6" />
      <path d="M0 0l24 18M24 0L0 18" stroke="#c8102e" strokeWidth="1.2" />
      <path d="M12 0v18M0 9h24" stroke="#f5f3ee" strokeWidth="6" />
      <path d="M12 0v18M0 9h24" stroke="#c8102e" strokeWidth="3.6" />
    </svg>
  );
}

export function LocaleSwitcher({
  className,
  triggerClassName,
  panelClassName,
  onNavigate,
}: {
  className?: string;
  triggerClassName?: string;
  panelClassName?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    routing.locales.indexOf(locale),
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) {
      buttonRef.current?.focus({ preventScroll: true });
    }
  }

  function select(nextLocale: Locale) {
    close(true);
    if (nextLocale === locale) return;
    const href = `${pathname}${window.location.search}${window.location.hash}`;
    router.replace(href, { locale: nextLocale });
    onNavigate?.();
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      optionRefs.current[activeIndex]?.focus({ preventScroll: true });
    }
  }, [open, activeIndex]);

  function moveActive(delta: number) {
    const count = routing.locales.length;
    setActiveIndex((index) => (index + delta + count) % count);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        setActiveIndex(routing.locales.indexOf(locale));
        setOpen(true);
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(routing.locales.length - 1);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close();
        break;
    }
  }

  const current = localeMeta[locale];

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keydown bubbles from the inner button/options, all interactive
    <div
      className={cn("relative", className)}
      ref={rootRef}
      onKeyDown={onKeyDown}
    >
      <button
        ref={buttonRef}
        type="button"
        className={cn(
          "group/locale inline-flex min-h-[2.55rem] cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-border bg-transparent py-[0.3rem] pr-3 pl-[0.35rem] text-[0.77rem] font-semibold transition-[border-color,background-color,transform] duration-[0.25s] ease-(--studio-ease) hover:-translate-y-px hover:border-foreground aria-expanded:border-foreground aria-expanded:bg-foreground aria-expanded:text-background",
          triggerClassName,
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("label")}
        onClick={() => {
          if (!open) setActiveIndex(routing.locales.indexOf(locale));
          setOpen((value) => !value);
        }}
      >
        <span className="grid aspect-square w-[1.85rem] place-items-center overflow-hidden rounded-full bg-background outline -outline-offset-1 outline-border group-aria-expanded/locale:outline-[rgb(247_246_239/35%)] [&_svg]:h-[72%] [&_svg]:w-[72%] [&_svg]:rounded-[2px]">
          <Flag locale={locale} />
        </span>
        <span>{current.nativeName}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-[0.85rem] opacity-55 transition-transform duration-300 ease-(--studio-ease) group-aria-expanded/locale:rotate-180"
        />
      </button>
      {open && (
        <div
          className={cn(
            "absolute top-[calc(100%+0.5rem)] right-0 z-20 grid min-w-54 origin-top-right gap-[0.15rem] rounded-[0.4rem] border border-border bg-background p-[0.4rem] shadow-[0_0.5rem_1.25rem_rgb(36_31_25/8%),0_1.4rem_3rem_rgb(36_31_25/12%)] animate-[studio-locale-in_0.28s_var(--studio-ease)] motion-reduce:animate-none",
            panelClassName,
          )}
          role="listbox"
          aria-label={t("label")}
        >
          {routing.locales.map((localeOption, index) => {
            const meta = localeMeta[localeOption];
            const isActive = localeOption === locale;
            return (
              <button
                key={localeOption}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="option"
                aria-selected={isActive}
                tabIndex={-1}
                className="group/option flex w-full items-center gap-[0.7rem] rounded-lg bg-transparent px-[0.55rem] py-2 text-start transition-colors duration-[0.18s] ease-(--studio-ease) hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                data-active={isActive || undefined}
                onClick={() => select(localeOption)}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <span className="grid aspect-square w-[2.35rem] flex-none place-items-center overflow-hidden rounded-lg bg-background outline -outline-offset-1 outline-border [&_svg]:h-[72%] [&_svg]:w-[72%] [&_svg]:rounded-[2px]">
                  <Flag locale={localeOption} />
                </span>
                <span className="grid flex-1 leading-tight">
                  <span
                    className={cn(
                      "text-[0.85rem] font-[550]",
                      isActive && "font-[650]",
                    )}
                  >
                    {meta.nativeName}
                  </span>
                  {meta.englishName !== meta.nativeName && (
                    <span className="text-[0.72rem] text-muted-foreground">
                      {meta.englishName}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "grid aspect-square w-[1.2rem] scale-[0.6] place-items-center rounded-full bg-primary text-primary-foreground opacity-0 transition-[opacity,transform] duration-[0.2s,0.25s] ease-(--studio-ease) [&_svg]:size-[0.7rem] [&_svg]:stroke-[3.5]",
                    isActive && "scale-100 opacity-100",
                  )}
                  aria-hidden="true"
                >
                  <Check />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
