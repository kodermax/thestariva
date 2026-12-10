import { isDefinedError } from "@orpc/client";
import { paths } from "@thestariva/config";
import { Badge, Button, Skeleton } from "@thestariva/ui";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteHeader } from "~/components/layout";
import { formatDuration } from "~/components/student/format";
import { LessonList } from "~/components/student/lesson-list";
import {
  LessonPlayer,
  type PlaybackMode,
} from "~/components/student/lesson-player";
import { Link } from "~/i18n/navigation";
import { buildMetadata } from "~/lib/seo";
import { api } from "~/orpc/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  return buildMetadata({
    locale,
    path: paths.masterclasses.detail(slug),
    title: "Урок мастер-класса",
    description: "Урок мастер-класса",
    noIndex: true,
  });
}

type SearchParams = Promise<{ playback?: string | string[] }>;

function parsePlaybackMode(value: string | string[] | undefined): PlaybackMode {
  const mode = Array.isArray(value) ? value[0] : value;
  return mode === "resume" || mode === "replay" ? mode : "auto";
}

export default function LessonWatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
  searchParams: SearchParams;
}) {
  const t = useTranslations("Student.watch");
  return (
    <>
      <SiteHeader title={t("backToClass")} />
      <div className="min-h-full bg-studio-ink text-white">
        <Suspense fallback={<WatchSkeleton />}>
          <WatchContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

function WatchSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_420px] lg:px-8">
      <Skeleton className="aspect-video rounded-3xl bg-white/10" />
      <Skeleton className="h-96 rounded-3xl bg-white/10" />
    </div>
  );
}

async function WatchContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
  searchParams: SearchParams;
}) {
  const [{ slug, lessonId }, { playback }] = await Promise.all([
    params,
    searchParams,
  ]);
  const t = await getTranslations("Student.watch");
  const detailT = await getTranslations("Student.detail");
  const masterclass = await api.masterclass.bySlug({ slug }).catch((error) => {
    if (isDefinedError(error) && error.code === "NOT_FOUND") return null;
    throw error;
  });
  if (!masterclass) notFound();

  const lessonIndex = masterclass.lessons.findIndex(
    (lesson) => lesson.id === lessonId,
  );
  const lesson = masterclass.lessons[lessonIndex];
  if (!lesson) notFound();
  if (!lesson.canWatch) redirect(paths.masterclasses.detail(slug));

  const previousLesson = masterclass.lessons[lessonIndex - 1];
  const nextLesson = masterclass.lessons[lessonIndex + 1];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Link
            href={paths.masterclasses.detail(slug)}
            className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            {t("backToClass")}
          </Link>
          <div>
            <p className="text-sm text-studio-gold">{masterclass.title}</p>
            <h1 className="mt-1 font-display text-3xl text-balance sm:text-5xl">
              {lesson.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-white/60">
              <span>{detailT("lesson", { number: lesson.number })}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDuration(lesson.durationSec)}</span>
              {lesson.completed ? (
                <Badge className="bg-studio-thread text-white">
                  <CheckCircle2 data-icon="inline-start" />
                  {t("completed")}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {previousLesson?.canWatch ? (
            <Button
              render={
                <Link
                  href={paths.masterclasses.lesson(slug, previousLesson.id)}
                />
              }
              variant="outline"
              className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft data-icon="inline-start" />
              {detailT("lesson", { number: previousLesson.number })}
            </Button>
          ) : null}
          {nextLesson?.canWatch ? (
            <Button
              render={
                <Link href={paths.masterclasses.lesson(slug, nextLesson.id)} />
              }
              className="bg-studio-thread text-white hover:bg-studio-thread/90"
            >
              {detailT("lesson", { number: nextLesson.number })}
              <ArrowRight data-icon="inline-end" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_410px]">
        <div className="min-w-0">
          <LessonPlayer
            lessonId={lesson.id}
            initialPositionSec={lesson.positionSec}
            playbackMode={parsePlaybackMode(playback)}
            nextLesson={
              nextLesson
                ? {
                    id: nextLesson.id,
                    href: paths.masterclasses.lesson(slug, nextLesson.id),
                    title: nextLesson.title,
                  }
                : null
            }
          />
          {lesson.description ? (
            <p className="mt-5 max-w-3xl whitespace-pre-line leading-7 text-white/68">
              {lesson.description}
            </p>
          ) : null}
        </div>

        <aside className="rounded-3xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur sm:p-5">
          <h2 className="mb-4 font-display text-2xl">{t("upNext")}</h2>
          <LessonList
            masterclass={masterclass}
            currentLessonId={lesson.id}
            dark
          />
        </aside>
      </div>
    </main>
  );
}
