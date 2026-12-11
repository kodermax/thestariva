import { db } from "@thestariva/db";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { z } from "zod";
import { getSession } from "~/auth/server";
import { LessonList, lessonHref } from "~/components/dashboard/lesson-list";
import {
  LessonPlayer,
  type PlaybackMode,
} from "~/components/dashboard/lesson-player";
import { Link, redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { formatDuration } from "~/lib/masterclasses";
import { getPlayback, getWatchMasterclass } from "~/lib/watch.server";
import { StudioDestination } from "../../../../../../studio-destination";

const lessonIdSchema = z.uuid();

type WatchPageProps = {
  params: Promise<{ locale: string; slug: string; lessonId: string }>;
  searchParams: Promise<{
    playback?: string | string[];
    autoplay?: string | string[];
  }>;
};

export async function generateMetadata({
  params,
}: WatchPageProps): Promise<Metadata> {
  const { locale, lessonId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Watch" });
  // The tab title should name the lesson, not a generic "watch" label.
  // Lesson titles are public catalog data — no access check needed here.
  const lessonIdResult = lessonIdSchema.safeParse(lessonId);
  const lessonRow = lessonIdResult.success
    ? await db.query.Lesson.findFirst({
        where: (lesson, { eq }) => eq(lesson.id, lessonIdResult.data),
        columns: { title: true, translations: true },
      })
    : undefined;
  let title = lessonRow?.title;
  if (lessonRow && locale !== "en") {
    const translations = lessonRow.translations as Partial<
      Record<"fr" | "es" | "ru" | "de", { title?: string }>
    > | null;
    title = translations?.[locale as "fr" | "es" | "ru" | "de"]?.title ?? title;
  }
  return {
    title: title ?? t("metadataTitle"),
    robots: { index: false, follow: false },
  };
}

function parsePlaybackMode(value: string | string[] | undefined): PlaybackMode {
  const mode = Array.isArray(value) ? value[0] : value;
  return mode === "resume" || mode === "replay" ? mode : "auto";
}

function parseAutoPlay(value: string | string[] | undefined): boolean {
  const flag = Array.isArray(value) ? value[0] : value;
  return flag === "1" || flag === "true";
}

export default function LessonWatchPage({
  params,
  searchParams,
}: WatchPageProps) {
  return (
    <StudioDestination accountArea>
      <Suspense fallback={<WatchSkeleton />}>
        <WatchContent params={params} searchParams={searchParams} />
      </Suspense>
    </StudioDestination>
  );
}

function WatchSkeleton() {
  return (
    <div
      className="grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
      aria-hidden="true"
    >
      <div className="aspect-video animate-pulse rounded-[0.35rem] bg-muted" />
      <div className="h-96 animate-pulse rounded-[0.35rem] bg-muted" />
    </div>
  );
}

async function WatchContent({ params, searchParams }: WatchPageProps) {
  const [{ locale, slug, lessonId }, { playback, autoplay }] =
    await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) notFound();
  if (!/^[a-z0-9-]{1,128}$/.test(slug)) notFound();

  const session = await getSession();
  const user = session?.user;
  if (!user) {
    redirect({
      href: `/auth/login?next=${encodeURIComponent(`/dashboard/masterclasses/${slug}/lessons/${lessonId}`)}` as Route,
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

  const lessonIndex = masterclass.lessons.findIndex(
    (lesson) => lesson.id === lessonId,
  );
  const lesson = masterclass.lessons[lessonIndex];
  if (!lesson) notFound();
  if (!lesson.canWatch) {
    redirect({
      href: `/dashboard/masterclasses/${slug}` as Route,
      locale: locale as Locale,
    });
  }

  const result = await getPlayback(
    user.id,
    lesson.id,
    (user as { language?: string | null }).language,
  );

  const previousLesson = masterclass.lessons[lessonIndex - 1];
  const nextLesson = masterclass.lessons[lessonIndex + 1];

  return (
    <div className="grid max-w-6xl gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-3">
          <nav
            aria-label={t("breadcrumbs")}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.82rem] font-medium text-muted-foreground"
          >
            <Link
              href="/dashboard"
              className="underline-offset-[0.25em] transition-colors hover:text-foreground hover:underline"
            >
              {t("breadcrumbStudio")}
            </Link>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <Link
              href={`/dashboard/masterclasses/${masterclass.slug}`}
              className="underline-offset-[0.25em] transition-colors hover:text-foreground hover:underline"
            >
              {masterclass.title}
            </Link>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <span aria-current="page" className="text-foreground">
              {lesson.title}
            </span>
          </nav>
          <div>
            <p className="text-[0.85rem] text-muted-foreground">
              {masterclass.title}
            </p>
            <h1 className="studio-destination-subtitle mt-1">{lesson.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.85rem] text-muted-foreground">
              <span>{t("lesson", { number: lesson.number })}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lesson.durationSec
                  ? formatDuration(lesson.durationSec, locale)
                  : "—"}
              </span>
              {lesson.completed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  {t("completed")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {previousLesson?.canWatch ? (
            <Link
              href={lessonHref(masterclass.slug, previousLesson.id)}
              className="studio-button studio-button-sm studio-outline"
            >
              <ArrowLeft aria-hidden="true" />
              {t("lesson", { number: previousLesson.number })}
            </Link>
          ) : null}
          {nextLesson?.canWatch ? (
            <Link
              href={lessonHref(masterclass.slug, nextLesson.id)}
              className="studio-button studio-button-sm studio-primary"
            >
              {t("lesson", { number: nextLesson.number })}
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {result.status === "ok" ? (
            <LessonPlayer
              key={lesson.id}
              playbackData={result.playback}
              initialPositionSec={lesson.positionSec}
              playbackMode={parsePlaybackMode(playback)}
              autoPlay={parseAutoPlay(autoplay)}
              nextLesson={
                nextLesson?.canWatch
                  ? {
                      href: lessonHref(masterclass.slug, nextLesson.id),
                      title: nextLesson.title,
                    }
                  : null
              }
            />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded-[0.35rem] bg-muted p-6 text-center text-[0.9rem] text-muted-foreground">
              {result.status === "processing"
                ? t("videoProcessing")
                : t("videoUnavailable")}
            </div>
          )}
          {lesson.description ? (
            <p className="mt-5 max-w-3xl leading-[1.65] whitespace-pre-line text-muted-foreground">
              {lesson.description}
            </p>
          ) : null}
        </div>

        <aside className="grid content-start gap-4 border border-border bg-muted/60 p-4 sm:p-5">
          <h2 className="font-serif text-[1.35rem] leading-tight font-[560] tracking-[-0.02em]">
            {t("upNext")}
          </h2>
          <LessonList
            masterclass={masterclass}
            currentLessonId={lesson.id}
            locale={locale}
          />
        </aside>
      </div>
    </div>
  );
}
