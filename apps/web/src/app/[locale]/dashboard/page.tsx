import { ArrowRight, Check, Clock3, Play } from "lucide-react";
import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { RedeemCodeForm } from "~/components/dashboard/redeem-code-form";
import { SignOutButton } from "~/components/dashboard/sign-out-button";
import { Link, redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import {
  getAccountDashboardData,
  type OwnedMasterclass,
} from "~/lib/account.server";
import { type CatalogMasterclass, formatDuration } from "~/lib/masterclasses";
import { SUPPORT_EMAIL } from "~/lib/site";
import { StudioDestination } from "../../studio-destination";
import { StudioProductImage } from "../../studio-home";

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    start?: string | string[];
    redeem?: string | string[];
  }>;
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
    <StudioDestination accountArea>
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
      <div className="h-52 animate-pulse rounded-[0.35rem] bg-muted" />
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

  const { start, redeem } = await searchParams;
  const requestedStart = Array.isArray(start) ? start[0] : start;
  const requestedRedeem = Array.isArray(redeem) ? redeem[0] : redeem;
  const startSlug =
    requestedStart && /^[a-z0-9-]{1,128}$/.test(requestedStart)
      ? requestedStart
      : undefined;
  const returnQuery = new URLSearchParams();
  if (startSlug) returnQuery.set("start", startSlug);
  if (requestedRedeem === "1") returnQuery.set("redeem", "1");
  const returnQueryString = returnQuery.toString();
  const returnPath = `/dashboard${returnQueryString ? `?${returnQueryString}` : ""}`;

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
  const { owned, free, continueWatching, totals } =
    await getAccountDashboardData(user.id, locale as Locale);
  const firstName = user.name?.trim().split(/\s+/)[0];

  if (
    startSlug &&
    [...owned, ...free].some((masterclass) => masterclass.slug === startSlug)
  ) {
    redirect({
      href: `/dashboard/masterclasses/${encodeURIComponent(startSlug)}` as Route,
      locale,
    });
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
              {totals.ownedCount}
            </dd>
          </div>
          <div className="border-t border-border pt-3">
            <dt className="text-muted-foreground">{t("statsCompleted")}</dt>
            <dd className="mt-1 font-serif text-[2rem] leading-none font-[560]">
              {totals.completedLessons}
            </dd>
          </div>
          <div className="border-t border-border pt-3 max-sm:col-span-2">
            <dt className="text-muted-foreground">{t("statsLibrary")}</dt>
            <dd className="mt-1 font-serif text-[2rem] leading-none font-[560]">
              {formatDuration(totals.libraryDurationSec, locale)}
            </dd>
          </div>
        </dl>
      </section>

      {continueWatching ? (
        <section aria-labelledby="continue-watching-title">
          <Link
            href={
              `/dashboard/masterclasses/${encodeURIComponent(continueWatching.slug)}/lessons/${continueWatching.lessonId}?playback=resume` as Route
            }
            className="group grid overflow-hidden border border-border bg-background sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]"
          >
            <StudioProductImage
              src={continueWatching.coverUrl}
              alt={continueWatching.title}
              className="aspect-4/5 max-sm:aspect-video sm:h-full"
              sizes="(min-width: 640px) 256px, 100vw"
            />
            <div className="grid content-center gap-4 p-[clamp(1.25rem,3vw,2.25rem)]">
              <p className="studio-kicker">{t("continueKicker")}</p>
              <div className="grid gap-1.5">
                <h2
                  id="continue-watching-title"
                  className="font-serif text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.1] font-[560] tracking-[-0.02em] group-hover:underline group-hover:underline-offset-[0.25em]"
                >
                  {continueWatching.title}
                </h2>
                <p className="text-[0.92rem] text-muted-foreground">
                  {continueWatching.lessonTitle}
                </p>
              </div>
              <div className="grid max-w-md gap-2">
                <div
                  className="h-1 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={continueWatching.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t("progressLabel", {
                    percent: continueWatching.percent,
                  })}
                >
                  <div
                    className="h-full bg-brass"
                    style={{ width: `${continueWatching.percent}%` }}
                  />
                </div>
                <p className="text-[0.8rem] font-medium text-muted-foreground">
                  {continueWatching.positionSec > 0 &&
                  continueWatching.durationSec
                    ? t("continuePosition", {
                        position: formatDuration(
                          continueWatching.positionSec,
                          locale,
                        ),
                        duration: formatDuration(
                          continueWatching.durationSec,
                          locale,
                        ),
                      })
                    : null}{" "}
                  {t("progressLabel", { percent: continueWatching.percent })}
                </p>
              </div>
              <div>
                <span className="studio-button studio-dark studio-button-sm">
                  <Play aria-hidden="true" className="size-[0.95rem]" />
                  {t("continueResume")}
                </span>
              </div>
            </div>
          </Link>
        </section>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid gap-5 max-lg:order-2">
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
                <OwnedMasterclassCard
                  key={masterclass.slug}
                  masterclass={masterclass}
                  labels={{
                    progress: t("progressLabel", {
                      percent: masterclass.progress.percent,
                    }),
                    lessons: t("progressLessons", {
                      completed: masterclass.progress.completedLessons,
                      total: masterclass.progress.totalLessons,
                    }),
                    completed: t("completedBadge"),
                    start: t("startTutorial"),
                    resume: t("continueResume"),
                  }}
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

        <aside
          id="redeem"
          className="grid scroll-mt-24 gap-4 border border-border bg-muted/70 p-[clamp(1.1rem,2.5vw,1.5rem)] max-lg:order-1 lg:sticky lg:top-24"
        >
          <div className="grid gap-2">
            <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
              {t("redeem.title")}
            </h2>
            <p className="text-[0.88rem] leading-[1.6] text-muted-foreground">
              {t("redeem.description")}
            </p>
          </div>
          <RedeemCodeForm />
          <p className="border-t border-border pt-4 text-[0.82rem] leading-[1.55] text-muted-foreground">
            {t("supportHelp")}{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-medium text-foreground underline underline-offset-[0.2em] hover:text-brass"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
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
              <CatalogCard
                key={masterclass.slug}
                masterclass={masterclass}
                actionLabel={t("startFree")}
                href={`/dashboard/masterclasses/${encodeURIComponent(masterclass.slug)}`}
                locale={locale}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function OwnedMasterclassCard({
  masterclass,
  labels,
}: {
  masterclass: OwnedMasterclass;
  labels: {
    progress: string;
    lessons: string;
    completed: string;
    start: string;
    resume: string;
  };
}) {
  const { progress } = masterclass;
  const href = `/dashboard/masterclasses/${encodeURIComponent(masterclass.slug)}`;
  return (
    <article className="grid overflow-hidden border border-border bg-background">
      <Link
        href={href as Route}
        className="group grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 p-4"
      >
        <StudioProductImage
          src={masterclass.coverUrl}
          alt={masterclass.title}
          className="aspect-4/5 rounded-lg"
          sizes="104px"
        />
        <div className="grid content-start gap-2 py-1">
          <h3 className="font-serif text-[1.25rem] leading-[1.2] font-[560] tracking-[-0.02em] group-hover:underline group-hover:underline-offset-[0.25em]">
            {masterclass.title}
          </h3>
          <div className="mt-auto grid gap-1.5 pt-2">
            <div
              className="h-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={labels.progress}
            >
              <div
                className="h-full bg-brass"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] font-medium text-muted-foreground">
              {progress.completed ? (
                <span className="flex items-center gap-1.5 text-brass">
                  <Check aria-hidden="true" className="size-[0.9rem]" />
                  {labels.completed}
                </span>
              ) : (
                <>
                  <span>{labels.progress}</span>
                  <span aria-hidden="true">·</span>
                  <span>{labels.lessons}</span>
                </>
              )}
            </p>
          </div>
          <span className="studio-text-link mt-1 text-[0.78rem]">
            {progress.completed
              ? labels.completed
              : progress.started
                ? labels.resume
                : labels.start}{" "}
            <ArrowRight aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}

function CatalogCard({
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
      <Link
        href={href as Route}
        className="group grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 p-4"
      >
        <StudioProductImage
          src={masterclass.coverUrl}
          alt={masterclass.title}
          className="aspect-4/5 rounded-lg"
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
      </Link>
    </article>
  );
}
