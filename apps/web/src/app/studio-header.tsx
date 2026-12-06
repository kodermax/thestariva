"use client";

import { cn } from "@thestariva/ui";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useRef } from "react";
import { useSession } from "~/auth/client";
import { Link } from "~/i18n/navigation";
import { BrandMark } from "~/lib/brand";
import { SITE_NAME } from "~/lib/site";
import { LocaleSwitcher } from "./locale-switcher";

export function Wordmark({
  className,
  iconClassName,
}: {
  className?: string;
  iconClassName?: string;
}) {
  const t = useTranslations("Header");
  return (
    <Link
      className={cn(
        "inline-flex w-fit items-center gap-[0.55rem] whitespace-nowrap text-[clamp(1.2rem,2vw,1.55rem)] leading-none font-[640] tracking-[-0.06em]",
        className,
      )}
      href="/"
      aria-label={t("homeAria", { siteName: SITE_NAME })}
      transitionTypes={["studio-nav"]}
    >
      <span
        className={cn(
          "grid aspect-square w-8 place-items-center rounded-[0.42rem] bg-studio-night text-studio-lime",
          iconClassName,
        )}
      >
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

function StudioNavLinks({
  linkClassName,
  onNavigate,
}: {
  linkClassName?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Header");
  return navigation.map(([label, href]) => (
    <Link
      key={href}
      className={linkClassName}
      href={href}
      onClick={onNavigate}
      transitionTypes={["studio-nav"]}
    >
      {t(label)}
    </Link>
  ));
}

function StudioAccountLinks({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Header");
  /*
   * Session state arrives client-side; until it resolves we optimistically
   * render the sign-in button, so anonymous visitors never see a flash of
   * the signed-in state.
   */
  const { data: session } = useSession();
  const outlineClass = mobile
    ? "min-h-11 border-white/30 hover:bg-[#323a2f]"
    : "studio-outline";
  const darkClass = mobile
    ? "min-h-11 bg-studio-lime text-studio-night"
    : "studio-dark";
  return (
    <>
      <Link
        className={cn("studio-button studio-button-sm", outlineClass)}
        href="/dashboard"
        transitionTypes={["studio-nav"]}
        onClick={onNavigate}
      >
        {t("redeemCode")}
      </Link>
      {session?.user ? (
        <Link
          className={cn("studio-button studio-button-sm", darkClass)}
          href="/dashboard"
          transitionTypes={["studio-nav"]}
          onClick={onNavigate}
        >
          {t("myStudio")} <ArrowUpRight aria-hidden="true" />
        </Link>
      ) : (
        <a
          className={cn("studio-button studio-button-sm", darkClass)}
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
    <header
      className="sticky top-0 z-10 border-b border-border bg-[color-mix(in_srgb,var(--background)_94%,transparent)] backdrop-blur-lg [view-transition-name:studio-header]"
      data-studio-header=""
    >
      <div className="studio-shell grid min-h-[4.65rem] grid-cols-[1fr_auto_1fr] items-center gap-5 max-[1000px]:relative max-[1000px]:min-h-[4.2rem] max-[1000px]:grid-cols-[minmax(0,1fr)_auto] max-[1000px]:gap-3">
        <Wordmark className="max-[1000px]:text-[1.32rem]" />
        <nav
          aria-label={t("mainNavigation")}
          className="flex flex-wrap items-center justify-center gap-[clamp(1rem,2.8vw,2.4rem)] text-[0.82rem] font-medium max-[1000px]:hidden [&_a:hover]:underline [&_a:hover]:underline-offset-[0.4em]"
        >
          <StudioNavLinks />
        </nav>
        <div className="flex items-center justify-self-end gap-[0.45rem] max-[1000px]:hidden">
          <Suspense fallback={null}>
            <LocaleSwitcher />
          </Suspense>
          <StudioAccountLinks />
        </div>
        <details
          ref={menu}
          className="hidden max-[1000px]:block"
          data-studio-mobile-menu=""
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
          <summary
            ref={summary}
            className="flex min-h-11 w-fit cursor-pointer list-none touch-manipulation items-center gap-[0.6rem] rounded-full border border-border px-[0.85rem] text-[0.8rem] font-semibold active:bg-studio-lime motion-safe:transition-[scale,background-color,color,border-color] motion-safe:duration-200 motion-safe:ease-(--studio-ease) motion-safe:active:scale-[0.96] motion-safe:active:duration-75 [--studio-press-scale:0.96] [details[open]_&]:border-studio-lime [details[open]_&]:bg-studio-lime [&::-webkit-details-marker]:hidden [&_svg]:size-[1.05rem]"
          >
            {t("menu")}{" "}
            <Menu aria-hidden="true" className="[details[open]_&]:hidden" />{" "}
            <X aria-hidden="true" className="hidden [details[open]_&]:block" />
          </summary>
          <div
            className="absolute inset-x-auto right-0 top-[calc(100%+0.55rem)] max-h-[calc(100dvh-6.5rem)] w-[min(100%,25rem)] overflow-auto rounded-[0.9rem] border border-[#3c4437] bg-studio-night p-[clamp(0.9rem,3.8vw,1.35rem)] text-studio-cream shadow-[0_1.15rem_2.5rem_rgb(30_34_27/22%)] [--ring:var(--studio-lime)] motion-safe:animate-[studio-rise_300ms_var(--studio-ease)_both]"
            data-studio-mobile-panel=""
          >
            <nav aria-label={t("mainNavigation")} className="grid">
              <StudioNavLinks
                linkClassName="flex min-h-[3.2rem] items-center border-b border-studio-cream/20 text-[1.15rem] font-[550] tracking-[-0.035em]"
                onNavigate={closeMenu}
              />
            </nav>
            <div className="mt-[1.15rem] grid grid-cols-2 gap-2">
              <StudioAccountLinks mobile onNavigate={closeMenu} />
              <Suspense fallback={null}>
                <LocaleSwitcher
                  className="col-span-2"
                  triggerClassName="min-h-11 w-full justify-center border-white/30 aria-expanded:border-studio-lime aria-expanded:bg-studio-lime aria-expanded:text-studio-night"
                  panelClassName="static mt-[0.45rem] origin-top text-studio-night"
                  onNavigate={closeMenu}
                />
              </Suspense>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
