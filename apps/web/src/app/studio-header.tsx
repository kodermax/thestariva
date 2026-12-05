"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useRef } from "react";
import { useSession } from "~/auth/client";
import { Link } from "~/i18n/navigation";
import { BrandMark } from "~/lib/brand";
import { SITE_NAME } from "~/lib/site";
import { LocaleSwitcher } from "./locale-switcher";

export function Wordmark() {
  const t = useTranslations("Header");
  return (
    <Link
      className="studio-wordmark"
      href="/"
      aria-label={t("homeAria", { siteName: SITE_NAME })}
      transitionTypes={["studio-nav"]}
    >
      <span className="studio-wordmark-icon">
        <BrandMark size={24} />
      </span>
      {SITE_NAME}
    </Link>
  );
}

const navigation = [
  ["tutorials", "/#tutorials"],
  ["howItWorks", "/#how-it-works"],
  ["about", "/#about"],
] as const;

function StudioNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Header");
  return navigation.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      onClick={onNavigate}
      transitionTypes={["studio-nav"]}
    >
      {t(label)}
    </Link>
  ));
}

function StudioAccountLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Header");
  /*
   * Session state arrives client-side; until it resolves we optimistically
   * render the sign-in button, so anonymous visitors never see a flash of
   * the signed-in state.
   */
  const { data: session } = useSession();
  return (
    <>
      <Link
        className="studio-button studio-button-sm studio-outline"
        href="/dashboard"
        transitionTypes={["studio-nav"]}
        onClick={onNavigate}
      >
        {t("redeemCode")}
      </Link>
      {session?.user ? (
        <Link
          className="studio-button studio-button-sm studio-dark"
          href="/dashboard"
          transitionTypes={["studio-nav"]}
          onClick={onNavigate}
        >
          {t("myStudio")} <ArrowUpRight aria-hidden="true" />
        </Link>
      ) : (
        <a
          className="studio-button studio-button-sm studio-dark"
          href="/login"
          onClick={onNavigate}
        >
          {t("studioLogin")} <ArrowUpRight aria-hidden="true" />
        </a>
      )}
    </>
  );
}

export function StudioHeader() {
  const t = useTranslations("Header");
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeMenu() {
    if (menu.current?.open) {
      menu.current.open = false;
      summary.current?.focus({ preventScroll: true });
    }
  }

  return (
    <header className="studio-header">
      <div className="studio-shell studio-header-inner">
        <Wordmark />
        <nav aria-label={t("mainNavigation")} className="studio-header-nav">
          <StudioNavLinks />
        </nav>
        <div className="studio-header-actions">
          <Suspense fallback={null}>
            <LocaleSwitcher />
          </Suspense>
          <StudioAccountLinks />
        </div>
        <details
          ref={menu}
          className="studio-mobile-menu"
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              event.preventDefault();
              closeMenu();
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              event.currentTarget.open = false;
            }
          }}
        >
          <summary ref={summary}>
            {t("menu")} <Menu aria-hidden="true" /> <X aria-hidden="true" />
          </summary>
          <div className="studio-mobile-panel">
            <nav aria-label={t("mainNavigation")}>
              <StudioNavLinks onNavigate={closeMenu} />
            </nav>
            <div className="studio-mobile-account">
              <StudioAccountLinks onNavigate={closeMenu} />
              <Suspense fallback={null}>
                <LocaleSwitcher onNavigate={closeMenu} />
              </Suspense>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
