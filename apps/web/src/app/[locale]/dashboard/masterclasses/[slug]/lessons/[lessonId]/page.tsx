import { db } from "@thestariva/db";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { z } from "zod";
import { StudioLoading } from "~/app/studio-loading";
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
    <StudioLoading>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="aspect-video rounded-3xl bg-muted" />
        <div className="h-96 rounded-3xl bg-muted" />
      </div>
    </StudioLoading>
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
    <div className="grid grid-cols-1 gap-4">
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
      </nav>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          {result.status === "ok" ? (
            <LessonPlayer
              key={`${user.id}:${lesson.id}`}
              userId={user.id}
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
            <div className="flex aspect-video w-full items-center justify-center rounded-3xl bg-studio-night p-6 text-center text-studio-cream">
              {result.status === "processing"
                ? t("videoProcessing")
                : t("videoUnavailable")}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span>{t("lesson", { number: lesson.number })}</span>
                {lesson.durationSec ? (
                  <span>{formatDuration(lesson.durationSec, locale)}</span>
                ) : null}
                {lesson.completed ? (
                  <span className="inline-flex items-center gap-1 text-primary">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    {t("completed")}
                  </span>
                ) : null}
              </div>
              <h1 className="studio-destination-subtitle">{lesson.title}</h1>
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
                  className="studio-button studio-button-sm studio-dark"
                >
                  {t("nextLessonLabel")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
          {lesson.description ? (
            <p className="mt-5 max-w-3xl leading-[1.65] whitespace-pre-line text-muted-foreground">
              {lesson.description}
            </p>
          ) : null}
        </div>

        <aside className="grid content-start gap-3 rounded-3xl bg-muted p-3">
          <h2 className="px-3 pt-2 text-xl font-bold tracking-tight">
            {t("upNext")}
          </h2>
          <p className="px-3 pb-1 text-sm text-muted-foreground">
            {t("lessonsProgress", {
              completed: masterclass.lessons.filter((item) => item.completed)
                .length,
              total: masterclass.lessons.length,
            })}
          </p>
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
