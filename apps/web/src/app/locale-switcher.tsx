"use client";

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

export function LocaleSwitcher({ onNavigate }: { onNavigate?: () => void }) {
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
    <div className="studio-locale" ref={rootRef} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className="studio-locale-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("label")}
        onClick={() => {
          if (!open) setActiveIndex(routing.locales.indexOf(locale));
          setOpen((value) => !value);
        }}
      >
        <span className="studio-locale-flag">
          <Flag locale={locale} />
        </span>
        <span className="studio-locale-name">{current.nativeName}</span>
        <ChevronDown aria-hidden="true" className="studio-locale-chevron" />
      </button>
      {open && (
        <div
          className="studio-locale-panel"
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
                className="studio-locale-option"
                data-active={isActive || undefined}
                onClick={() => select(localeOption)}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <span className="studio-locale-flag studio-locale-flag-lg">
                  <Flag locale={localeOption} />
                </span>
                <span className="studio-locale-text">
                  <span className="studio-locale-native">
                    {meta.nativeName}
                  </span>
                  {meta.englishName !== meta.nativeName && (
                    <span className="studio-locale-english">
                      {meta.englishName}
                    </span>
                  )}
                </span>
                <span className="studio-locale-check" aria-hidden="true">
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
