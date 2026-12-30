import {
  ArrowLeft,
  CalendarClock,
  Check,
  Clock3,
  Download,
  FileText,
  LockKeyhole,
  MessageCircle,
  Play,
} from "lucide-react";
import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StudioLoading } from "~/app/studio-loading";
import { getSession } from "~/auth/server";
import { LessonList, lessonHref } from "~/components/dashboard/lesson-list";
import { RedeemCodeForm } from "~/components/dashboard/redeem-code-form";
import { Link, redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { formatDuration, localizeCatalog } from "~/lib/masterclasses";
import { getPublishedMasterclasses } from "~/lib/masterclasses.server";
import { getWatchMasterclass } from "~/lib/watch.server";
import { StudioDestination } from "../../../../studio-destination";
import { StudioProductImage } from "../../../../studio-home";

type DetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({
  params,
}: DetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Watch" });
  // Public catalog data is cached and safe to read here — the tab title
  // should name the class, not a generic "watch" label.
  const catalog = await getPublishedMasterclasses();
  const localized = localizeCatalog(catalog, locale as Locale);
  const masterclass = localized.find((entry) => entry.slug === slug);
  return {
    title: masterclass?.title ?? t("metadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default function DashboardMasterclassPage({ params }: DetailPageProps) {
  return (
    <StudioDestination accountArea>
      <Suspense fallback={<DetailSkeleton />}>
        <DetailContent params={params} />
      </Suspense>
    </StudioDestination>
  );
}

function DetailSkeleton() {
  return (
    <StudioLoading>
      <div className="grid gap-6">
        <div className="h-6 w-32 rounded-full bg-muted" />
        <div className="h-96 rounded-[2rem] bg-clay" />
        <div className="h-40 rounded-3xl bg-muted" />
      </div>
    </StudioLoading>
  );
}

function formatReleaseDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

async function DetailContent({ params }: DetailPageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  if (!/^[a-z0-9-]{1,128}$/.test(slug)) notFound();

  const session = await getSession();
  const user = session?.user;
  if (!user) {
    redirect({
      href: `/auth/login?next=${encodeURIComponent(`/dashboard/masterclasses/${slug}`)}` as Route,
      locale: locale as Locale,
    });
    return null;
  }

  const t = await getTranslations("Watch");
  const masterclass = await getWatchMasterclass(
    slug,
    user.id,
    locale as Locale,
  );
  if (!masterclass) notFound();

  const completedCount = masterclass.lessons.filter(
    (lesson) => lesson.completed,
  ).length;
  const totalLessons = masterclass.lessons.length;
  const percent =
    totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
  const totalDurationSec = masterclass.lessons.reduce(
    (total, lesson) => total + (lesson.durationSec ?? 0),
    0,
  );
  // Continue where the student stopped: the first unfinished watchable
  // lesson, or the first watchable one when everything is done.
  const startLesson =
    masterclass.lessons.find(
      (lesson) => lesson.canWatch && !lesson.completed,
    ) ?? masterclass.lessons.find((lesson) => lesson.canWatch);
  const watchableCount = masterclass.lessons.filter(
    (lesson) => lesson.canWatch,
  ).length;
  const lockedOut = !masterclass.hasFullAccess && watchableCount === 0;
  const processingOnly =
    masterclass.isReleased &&
    masterclass.hasFullAccess &&
    totalLessons > 0 &&
    watchableCount === 0;
  const accessDescriptionSuffix = masterclass.hasMaterialFiles
    ? masterclass.hasSupportChat
      ? "FilesAndChat"
      : "Files"
    : masterclass.hasSupportChat
      ? "Chat"
      : "";
  const whatYouLearn = [...new Set(masterclass.whatYouLearn)];
  const materials = [...new Set(masterclass.materials)];
  const briefFiles = masterclass.brief
    ? [
        ...new Map(
          masterclass.brief.files.map((file) => [file.url, file]),
        ).values(),
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-[clamp(1.25rem,3vw,2.5rem)]">
      <section className="grid gap-4">
        <Link href="/dashboard" className="studio-text-link w-fit">
          <ArrowLeft aria-hidden="true" />
          {t("backToDashboard")}
        </Link>
      </section>

      <section className="grid overflow-hidden rounded-[2rem] bg-clay md:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
        <StudioProductImage
          src={masterclass.coverUrl}
          alt={masterclass.title}
          preload
          className="max-md:aspect-video md:min-h-80"
          imageClassName="object-cover"
          sizes="(max-width: 768px) 100vw, 36vw"
        />
        <div className="grid content-center gap-5 p-[clamp(1.25rem,4vw,3.5rem)]">
          <div className="grid gap-3">
            <h1 className="studio-destination-title">{masterclass.title}</h1>
            {masterclass.subtitle ? (
              <p className="font-serif text-[clamp(1.1rem,1.8vw,1.4rem)] leading-[1.35] text-foreground/82">
                {masterclass.subtitle}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.82rem] font-medium text-muted-foreground [&_svg]:size-[0.95rem] [&_svg]:text-brass">
              <span className="flex items-center gap-1.5">
                <Play aria-hidden="true" />
                {t("lessonsProgress", {
                  completed: completedCount,
                  total: totalLessons,
                })}
              </span>
              {totalDurationSec > 0 ? (
                <span className="flex items-center gap-1.5">
                  <Clock3 aria-hidden="true" />
                  {formatDuration(totalDurationSec, locale)}
                </span>
              ) : null}
            </div>
          </div>

          {masterclass.hasFullAccess && totalLessons > 0 ? (
            <div className="grid gap-2">
              <div className="flex items-center justify-between text-[0.8rem] text-muted-foreground">
                <span>{t("progressLabel", { percent })}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-foreground/15">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          ) : null}

          {startLesson ? (
            <div>
              <Link
                href={lessonHref(masterclass.slug, startLesson.id)}
                className="studio-button studio-dark"
              >
                <Play aria-hidden="true" />
                {completedCount > 0 ? t("continue") : t("start")}
              </Link>
            </div>
          ) : null}

          {!masterclass.isReleased && masterclass.releaseAt ? (
            <p className="flex items-start gap-2 rounded-[0.55rem] border border-brass/40 bg-brass/10 px-4 py-3 text-[0.88rem] leading-normal">
              <CalendarClock
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brass"
              />
              {t("releaseNotice", {
                date: formatReleaseDate(masterclass.releaseAt, locale),
              })}
            </p>
          ) : null}

          {processingOnly ? (
            <p className="rounded-[0.55rem] border border-border bg-muted/70 px-4 py-3 text-[0.88rem] leading-normal text-muted-foreground">
              {t("processingNotice")}
            </p>
          ) : null}
        </div>
      </section>

      {lockedOut ? (
        <section className="grid gap-5 rounded-3xl bg-muted p-[clamp(1.2rem,3vw,2rem)]">
          <div className="grid gap-2">
            <h2 className="flex items-center gap-2 font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
              <LockKeyhole aria-hidden="true" className="size-5 text-brass" />
              {t("lockedTitle")}
            </h2>
            <p className="max-w-2xl text-[0.9rem] leading-[1.6] text-muted-foreground">
              {t(`lockedDescription${accessDescriptionSuffix}`)}
            </p>
          </div>
          <div className="max-w-md">
            <RedeemCodeForm />
          </div>
        </section>
      ) : null}

      {!lockedOut && !masterclass.hasFullAccess ? (
        <section className="grid gap-4 rounded-3xl bg-muted p-[clamp(1.1rem,2.5vw,1.6rem)]">
          <div className="grid gap-2">
            <h2 className="font-serif text-[1.35rem] leading-tight font-[560] tracking-[-0.02em]">
              {t("previewTitle")}
            </h2>
            <p className="max-w-2xl text-[0.88rem] leading-[1.6] text-muted-foreground">
              {t(`previewDescription${accessDescriptionSuffix}`)}
            </p>
          </div>
          <div className="max-w-md">
            <RedeemCodeForm />
          </div>
        </section>
      ) : null}

      {masterclass.description ? (
        <section className="grid gap-4 border-t border-border pt-[clamp(1.75rem,4vw,3rem)]">
          <h2 className="studio-destination-subtitle">{t("about")}</h2>
          <p className="max-w-3xl leading-[1.7] whitespace-pre-line text-muted-foreground">
            {masterclass.description}
          </p>
        </section>
      ) : null}

      {whatYouLearn.length > 0 || materials.length > 0 ? (
        <section className="grid gap-[clamp(1.75rem,4vw,3.5rem)] border-t border-border pt-[clamp(1.75rem,4vw,3rem)] md:grid-cols-2">
          {whatYouLearn.length > 0 ? (
            <div>
              <h2 className="mb-4 font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
                {t("learnTitle")}
              </h2>
              <ul className="grid gap-2.5">
                {whatYouLearn.map((item) => (
                  <li
                    key={item}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 text-[0.92rem] leading-[1.55] text-muted-foreground"
                  >
                    <Check
                      aria-hidden="true"
                      className="mt-[0.2rem] size-4 text-primary"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {materials.length > 0 ? (
            <div>
              <h2 className="mb-4 font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
                {t("materialsTitle")}
              </h2>
              <ul className="border-t border-border">
                {materials.map((item) => (
                  <li
                    key={item}
                    className="border-b border-border py-2.5 text-[0.9rem] leading-normal text-muted-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {masterclass.brief &&
      (masterclass.brief.howTo || briefFiles.length > 0) ? (
        <section className="grid gap-5 rounded-3xl bg-primary/5 p-[clamp(1.2rem,3vw,2rem)]">
          <div className="grid gap-2">
            <h2 className="flex items-center gap-2 font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
              <FileText aria-hidden="true" className="size-5 text-primary" />
              {t("briefTitle")}
            </h2>
          </div>
          {briefFiles.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {briefFiles.map((file) => (
                <li key={file.url}>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 items-center justify-between gap-3 rounded-[0.35rem] border border-border bg-background px-4 py-3 text-[0.9rem] font-medium transition-colors hover:border-primary/50 hover:bg-muted/60"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FileText
                        aria-hidden="true"
                        className="size-4 shrink-0 text-primary"
                      />
                      <span className="truncate">{file.label}</span>
                    </span>
                    <Download
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          {masterclass.brief.howTo ? (
            <div className="grid gap-2">
              <h3 className="text-[0.85rem] font-semibold">
                {t("briefHowTo")}
              </h3>
              <p className="max-w-3xl text-[0.9rem] leading-[1.65] whitespace-pre-line text-muted-foreground">
                {masterclass.brief.howTo}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="grid gap-4 rounded-3xl bg-muted p-[clamp(1rem,2.5vw,1.6rem)]">
        <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
          {t("curriculum")}
        </h2>
        {totalLessons > 0 ? (
          <LessonList masterclass={masterclass} locale={locale} />
        ) : (
          <p className="text-[0.9rem] text-muted-foreground">
            {t("noLessons")}
          </p>
        )}
      </section>

      {masterclass.supportChatUrl ? (
        <section className="grid gap-3 rounded-3xl bg-muted p-[clamp(1.2rem,3vw,2rem)]">
          <div className="grid gap-2">
            <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
              {t("supportTitle")}
            </h2>
            <p className="max-w-2xl text-[0.9rem] leading-[1.6] text-muted-foreground">
              {t("supportDescription")}
            </p>
          </div>
          <div>
            <a
              href={masterclass.supportChatUrl}
              target="_blank"
              rel="noreferrer"
              className="studio-button studio-outline"
            >
              <MessageCircle aria-hidden="true" />
              {t("supportChat")}
            </a>
          </div>
        </section>
      ) : null}
    </div>
  );
}
