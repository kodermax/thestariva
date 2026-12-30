"use client";

import { cn } from "@thestariva/ui";
import {
  ArrowUpRight,
  ChevronDown,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState } from "react";
import { authClient, useSession } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";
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
        "inline-flex w-fit items-center gap-[0.55rem] whitespace-nowrap font-serif text-[clamp(1.34rem,2vw,1.68rem)] leading-none font-[560] tracking-[-0.035em]",
        className,
      )}
      href="/"
      aria-label={t("homeAria", { siteName: SITE_NAME })}
      transitionTypes={["studio-nav"]}
    >
      <span
        className={cn(
          "grid aspect-square w-7 place-items-center text-primary",
          iconClassName,
        )}
      >
        <BrandMark size={27} />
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

function HeaderSignOut({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Header");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setLoading(true);
    setError(false);
    try {
      const { error: signOutError } = await authClient.signOut();
      if (signOutError) {
        setError(true);
        return;
      }
      onNavigate?.();
      router.push("/");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={signOut}
        disabled={loading}
      >
        <LogOut aria-hidden="true" className="size-[0.95rem]" />
        {loading ? t("signingOut") : t("signOut")}
      </button>
      {error ? (
        <p
          role="alert"
          className="col-span-2 px-4 pb-2 text-[0.78rem] leading-[1.4] text-[#b4472f]"
        >
          {t("signOutFailed")}
        </p>
      ) : null}
    </>
  );
}

function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Header");
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeMenu() {
    if (menu.current?.open) {
      menu.current.open = false;
      summary.current?.focus({ preventScroll: true });
    }
  }

  const itemClass =
    "flex min-h-11 items-center gap-2.5 px-4 text-[0.85rem] font-medium transition-colors hover:bg-muted";

  return (
    <details
      ref={menu}
      className="relative"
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
        aria-label={t("accountMenu")}
        className="studio-button studio-button-sm studio-dark cursor-pointer list-none [&::-webkit-details-marker]:hidden"
      >
        {t("myStudio")}{" "}
        <ChevronDown
          aria-hidden="true"
          className="size-[0.9rem] transition-transform [details[open]_&]:rotate-180"
        />
      </summary>
      <div className="absolute right-0 top-[calc(100%+0.5rem)] z-20 grid w-56 overflow-hidden rounded-[0.35rem] border border-border bg-background py-1.5 shadow-[0_1rem_2.25rem_rgb(36_31_25/18%)] motion-safe:animate-[studio-rise_200ms_var(--studio-ease)_both]">
        <Link
          className={itemClass}
          href="/dashboard"
          transitionTypes={["studio-nav"]}
          onClick={() => {
            closeMenu();
            onNavigate?.();
          }}
        >
          <LayoutGrid aria-hidden="true" className="size-[0.95rem]" />
          {t("myStudio")}
        </Link>
        <Link
          className={itemClass}
          href="/dashboard/settings"
          transitionTypes={["studio-nav"]}
          onClick={() => {
            closeMenu();
            onNavigate?.();
          }}
        >
          <Settings aria-hidden="true" className="size-[0.95rem]" />
          {t("settings")}
        </Link>
        <HeaderSignOut
          className={cn(itemClass, "w-full text-left")}
          onNavigate={() => {
            closeMenu();
            onNavigate?.();
          }}
        />
      </div>
    </details>
  );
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
   * Session state arrives client-side; while it resolves, render a neutral
   * placeholder — signed-in students must never see a flash of the
   * sign-in buttons.
   */
  const { data: session, isPending } = useSession();
  const outlineClass = mobile
    ? "min-h-12 border-white/30 hover:bg-white/10"
    : "studio-outline";
  const darkClass = mobile
    ? "min-h-12 bg-studio-lime text-studio-night"
    : "studio-dark";

  if (isPending) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "block h-[2.45rem] animate-pulse rounded-full",
          mobile ? "col-span-2 w-full bg-white/10" : "w-30 bg-muted",
        )}
      />
    );
  }

  if (session?.user) {
    if (!mobile) return <AccountMenu onNavigate={onNavigate} />;
    return (
      <>
        <Link
          className={cn("studio-button studio-button-sm col-span-2", darkClass)}
          href="/dashboard"
          transitionTypes={["studio-nav"]}
          onClick={onNavigate}
        >
          {t("myStudio")} <ArrowUpRight aria-hidden="true" />
        </Link>
        <Link
          className={cn("studio-button studio-button-sm", outlineClass)}
          href="/dashboard/settings"
          transitionTypes={["studio-nav"]}
          onClick={onNavigate}
        >
          {t("settings")}
        </Link>
        <HeaderSignOut
          className={cn(
            "studio-button studio-button-sm justify-center",
            outlineClass,
          )}
          onNavigate={onNavigate}
        />
      </>
    );
  }

  return (
    <>
      <Link
        className={cn("studio-button studio-button-sm", outlineClass)}
        href="/auth/signup"
        transitionTypes={["studio-nav"]}
        onClick={onNavigate}
      >
        {t("createAccount")}
      </Link>
      <a
        className={cn("studio-button studio-button-sm", darkClass)}
        href="/login"
        onClick={onNavigate}
      >
        {t("studioLogin")} <ArrowUpRight aria-hidden="true" />
      </a>
    </>
  );
}

export function StudioHeader() {
  const t = useTranslations("Header");
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (menu.current?.open && !event.composedPath().includes(menu.current)) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  function closeMenu() {
    if (menu.current?.open) {
      menu.current.open = false;
      summary.current?.focus({ preventScroll: true });
    }
  }

  return (
    <header
      className="sticky top-0 z-10 border-b border-border [.studio-home_&]:border-transparent [.studio-home_&]:py-1.5 bg-[color-mix(in_srgb,var(--background)_94%,transparent)] backdrop-blur-lg [view-transition-name:studio-header]"
      data-studio-header=""
    >
      <div className="studio-shell grid min-h-[4.8rem] grid-cols-[1fr_auto_auto] items-center gap-5 max-[1100px]:relative max-[1100px]:min-h-[4.2rem] max-[1100px]:grid-cols-[minmax(0,1fr)_auto] max-[1100px]:gap-3">
        <Wordmark className="max-[1000px]:text-[1.38rem]" />
        <nav
          aria-label={t("mainNavigation")}
          className="flex flex-wrap items-center justify-center gap-[clamp(1rem,2vw,2rem)] mr-4 text-sm font-semibold max-[1100px]:hidden [&_a:hover]:underline [&_a]:underline-offset-5"
        >
          <StudioNavLinks />
        </nav>
        <div className="flex items-center justify-self-end gap-[0.45rem] max-[1100px]:hidden">
          <Suspense fallback={null}>
            <LocaleSwitcher />
          </Suspense>
          <StudioAccountLinks />
        </div>
        <details
          ref={menu}
          className="hidden max-[1100px]:block"
          data-studio-mobile-menu=""
          onKeyDown={(event) => {
            if (
              !event.defaultPrevented &&
              event.key === "Escape" &&
              menu.current?.open
            ) {
              event.preventDefault();
              closeMenu();
            }
          }}
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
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
            className="absolute right-0 top-[calc(100%+0.55rem)] max-h-[calc(100dvh-6.5rem)] w-[min(100%,25rem)] overflow-auto overscroll-contain rounded-3xl bg-studio-night p-5 text-studio-cream shadow-[0_1rem_3rem_rgb(19_59_56/22%)] [--ring:var(--studio-lime)] motion-safe:animate-[studio-menu-in_200ms_var(--studio-ease)_both]"
            data-studio-mobile-panel=""
          >
            <nav aria-label={t("mainNavigation")} className="grid">
              <StudioNavLinks
                linkClassName="flex min-h-14 items-center border-b border-studio-cream/20 text-xl font-semibold tracking-tight hover:text-studio-lime"
                onNavigate={closeMenu}
              />
            </nav>
            <div className="mt-5 grid grid-cols-2 gap-2 [&>*]:col-span-2 [&_.studio-button]:whitespace-normal [&_.studio-button]:text-center">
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
