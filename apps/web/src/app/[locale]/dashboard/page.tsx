import { ArrowRight, Clock3, Play } from "lucide-react";
import type { Metadata, Route } from "next";
import { redirect as externalRedirect, notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { RedeemCodeForm } from "~/components/dashboard/redeem-code-form";
import { SignOutButton } from "~/components/dashboard/sign-out-button";
import { env } from "~/env";
import { Link, redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { getAccountDashboardData } from "~/lib/account.server";
import { type CatalogMasterclass, formatDuration } from "~/lib/masterclasses";
import { StudioDestination } from "../../studio-destination";
import { StudioProductImage } from "../../studio-home";

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ start?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: DashboardPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  return {
    title: t("metadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default function DashboardPage({
  params,
  searchParams,
}: DashboardPageProps) {
  return (
    <StudioDestination>
      <Suspense fallback={<DashboardSkeleton />}>
        <AccountContent params={params} searchParams={searchParams} />
      </Suspense>
    </StudioDestination>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid max-w-6xl gap-8" aria-hidden="true">
      <div className="h-28 max-w-2xl animate-pulse rounded-[0.35rem] bg-muted" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="h-80 animate-pulse rounded-[0.35rem] bg-muted" />
        <div className="h-72 animate-pulse rounded-[0.35rem] bg-muted" />
      </div>
    </div>
  );
}

async function AccountContent({ params, searchParams }: DashboardPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const { start } = await searchParams;
  const requestedStart = Array.isArray(start) ? start[0] : start;
  const startSlug =
    requestedStart && /^[a-z0-9-]{1,128}$/.test(requestedStart)
      ? requestedStart
      : undefined;
  const returnPath = startSlug
    ? `/dashboard?start=${encodeURIComponent(startSlug)}`
    : "/dashboard";

  const session = await getSession();
  const user = session?.user;
  if (!user) {
    redirect({
      href: { pathname: "/auth/login", query: { next: returnPath } },
      locale,
    });
    return null;
  }

  const t = await getTranslations("Dashboard");
  const { owned, free } = await getAccountDashboardData(
    user.id,
    locale as Locale,
  );
  const firstName = user.name?.trim().split(/\s+/)[0];
  const appOrigin = env.APP_URL.replace(/\/+$/, "");

  if (
    startSlug &&
    [...owned, ...free].some((masterclass) => masterclass.slug === startSlug)
  ) {
    externalRedirect(
      `${appOrigin}/masterclasses/${encodeURIComponent(startSlug)}` as Route,
    );
  }

  return (
    <div className="grid max-w-6xl gap-[clamp(2.5rem,5vw,4.5rem)]">
      <section className="grid gap-6 border-b border-border pb-[clamp(2rem,4vw,3.5rem)]">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="grid max-w-2xl gap-4">
            <p className="studio-kicker">{t("kicker")}</p>
            <h1 className="studio-destination-title">
              {firstName
                ? t("greeting", { name: firstName })
                : t("greetingFallback")}
            </h1>
            <p className="studio-intro">{t("intro")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="studio-button studio-button-sm studio-outline"
              href="/dashboard/settings"
            >
              {t("settingsLink")}
            </Link>
            <SignOutButton />
          </div>
        </div>
        <dl className="grid max-w-2xl grid-cols-2 gap-4 text-[0.88rem] sm:grid-cols-3">
          <div className="border-t border-border pt-3">
            <dt className="text-muted-foreground">{t("statsOwned")}</dt>
            <dd className="mt-1 font-serif text-[2rem] leading-none font-[560]">
              {owned.length}
            </dd>
          </div>
          <div className="border-t border-border pt-3">
            <dt className="text-muted-foreground">{t("statsFree")}</dt>
            <dd className="mt-1 font-serif text-[2rem] leading-none font-[560]">
              {free.length}
            </dd>
          </div>
          <div className="border-t border-border pt-3 max-sm:col-span-2">
            <dt className="text-muted-foreground">{t("accountEmail")}</dt>
            <dd className="mt-2 truncate font-medium">{user.email}</dd>
          </div>
        </dl>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="studio-destination-subtitle">{t("ownedTitle")}</h2>
              <p className="mt-2 text-[0.9rem] text-muted-foreground">
                {t("ownedDescription")}
              </p>
            </div>
            <Link className="studio-text-link" href="/#tutorials">
              {t("browseTutorials")} <ArrowRight aria-hidden="true" />
            </Link>
          </div>

          {owned.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {owned.map((masterclass) => (
                <MasterclassCard
                  key={masterclass.slug}
                  masterclass={masterclass}
                  actionLabel={t("openTutorial")}
                  href={`${appOrigin}/masterclasses/${encodeURIComponent(masterclass.slug)}`}
                  locale={locale}
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 border border-border bg-muted/60 p-[clamp(1.2rem,3vw,2rem)]">
              <h3 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
                {t("emptyTitle")}
              </h3>
              <p className="max-w-xl text-[0.92rem] leading-[1.65] text-muted-foreground">
                {t("emptyDescription")}
              </p>
              <div>
                <Link className="studio-button studio-dark" href="/#tutorials">
                  {t("chooseTutorial")} <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="grid gap-4 border border-border bg-muted/70 p-[clamp(1.1rem,2.5vw,1.5rem)] lg:sticky lg:top-24">
          <div className="grid gap-2">
            <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
              {t("redeem.title")}
            </h2>
            <p className="text-[0.88rem] leading-[1.6] text-muted-foreground">
              {t("redeem.description")}
            </p>
          </div>
          <RedeemCodeForm />
        </aside>
      </section>

      {free.length > 0 ? (
        <section className="grid gap-5 border-t border-border pt-[clamp(2rem,4vw,3.5rem)]">
          <div>
            <h2 className="studio-destination-subtitle">{t("freeTitle")}</h2>
            <p className="mt-2 text-[0.9rem] text-muted-foreground">
              {t("freeDescription")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {free.map((masterclass) => (
              <MasterclassCard
                key={masterclass.slug}
                masterclass={masterclass}
                actionLabel={t("startFree")}
                href={`${appOrigin}/masterclasses/${encodeURIComponent(masterclass.slug)}`}
                locale={locale}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function MasterclassCard({
  masterclass,
  actionLabel,
  href,
  locale,
}: {
  masterclass: CatalogMasterclass;
  actionLabel: string;
  href: string;
  locale: string;
}) {
  return (
    <article className="grid overflow-hidden border border-border bg-background">
      <a
        href={href}
        className="group grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 p-4"
      >
        <StudioProductImage
          src={masterclass.coverUrl}
          alt={masterclass.title}
          className="aspect-4/5 rounded-[0.25rem]"
          sizes="104px"
        />
        <div className="grid content-start gap-2 py-1">
          <h3 className="font-serif text-[1.25rem] leading-[1.2] font-[560] tracking-[-0.02em] group-hover:underline group-hover:underline-offset-[0.25em]">
            {masterclass.title}
          </h3>
          <p className="line-clamp-2 text-[0.82rem] leading-[1.45] text-muted-foreground">
            {masterclass.subtitle || masterclass.description}
          </p>
          <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-[0.75rem] font-medium text-muted-foreground [&_svg]:size-[0.9rem] [&_svg]:text-brass">
            <span className="flex items-center gap-1.5">
              <Play aria-hidden="true" />
              {masterclass.lessonsCount}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock3 aria-hidden="true" />
              {formatDuration(masterclass.durationSec, locale)}
            </span>
          </div>
          <span className="studio-text-link mt-2 text-[0.78rem]">
            {actionLabel} <ArrowRight aria-hidden="true" />
          </span>
        </div>
      </a>
    </article>
  );
}
