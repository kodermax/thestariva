import { isDefinedError } from "@orpc/client";
import { paths } from "@thestariva/config";
import { Badge, Button, Progress, Skeleton } from "@thestariva/ui";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Play,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteHeader } from "~/components/layout";
import { ActivationCodeForm } from "~/components/student/activation-code-form";
import { EnrollFreeButton } from "~/components/student/enroll-free-button";
import {
  formatDate,
  formatLessonsCount,
  formatPrice,
} from "~/components/student/format";
import { LessonList } from "~/components/student/lesson-list";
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
    title: "Мастер-класс",
    description: "Мастер-класс",
    noIndex: true,
  });
}

export default function MasterclassDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const t = useTranslations("Student.detail");
  return (
    <>
      <SiteHeader title={t("back")} />
      <div className="min-h-full bg-studio-paper">
        <Suspense fallback={<DetailSkeleton />}>
          <DetailContent params={params} />
        </Suspense>
      </div>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-8">
      <Skeleton className="h-96 rounded-[2rem]" />
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <Skeleton className="h-72 rounded-[1.5rem]" />
        <Skeleton className="h-72 rounded-[1.5rem]" />
      </div>
    </div>
  );
}

async function DetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const t = await getTranslations("Student.detail");
  const masterclass = await api.masterclass.bySlug({ slug }).catch((error) => {
    if (isDefinedError(error) && error.code === "NOT_FOUND") return null;
    throw error;
  });
  if (!masterclass) notFound();

  const releaseDate = formatDate(masterclass.releaseAt);
  const firstWatchable = masterclass.lessons.find((lesson) => lesson.canWatch);
  const startLessonId =
    masterclass.progress.nextLessonId &&
    masterclass.lessons.find(
      (lesson) => lesson.id === masterclass.progress.nextLessonId,
    )?.canWatch
      ? masterclass.progress.nextLessonId
      : firstWatchable?.id;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 lg:px-8 lg:py-8">
      <Link
        href={paths.dashboard.root}
        className="inline-flex w-fit items-center gap-2 text-sm text-studio-thread hover:underline"
      >
        <ArrowLeft className="size-4" />
        {t("back")}
      </Link>

      <section className="grid overflow-hidden rounded-[2rem] border border-studio-line bg-studio-cotton shadow-[0_24px_80px_rgba(23,35,31,0.09)] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative min-h-72 bg-studio-ink lg:min-h-105">
          {masterclass.coverUrl ? (
            <Image
              src={masterclass.coverUrl}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 52vw, 100vw"
              className="object-cover opacity-88"
            />
          ) : (
            <div className="studio-weave absolute inset-0" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-studio-ink/70 via-transparent to-transparent" />
        </div>

        <div className="flex flex-col justify-between gap-8 p-6 sm:p-8 lg:p-10">
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-studio-thread text-white">
                {formatPrice(masterclass.priceCents, masterclass.currency)}
              </Badge>
              <Badge variant="outline" className="border-studio-line">
                {formatLessonsCount(masterclass.progress.totalLessons)}
              </Badge>
            </div>
            <div className="space-y-3">
              <h1 className="font-display text-4xl leading-tight text-balance text-studio-ink sm:text-5xl">
                {masterclass.title}
              </h1>
              {masterclass.subtitle ? (
                <p className="text-lg leading-7 text-muted-foreground">
                  {masterclass.subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-5">
            {masterclass.access.hasFullAccess ? (
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>
                    {masterclass.progress.completedLessons} /{" "}
                    {masterclass.progress.totalLessons}
                  </span>
                  <span>{masterclass.progress.percent}%</span>
                </div>
                <Progress value={masterclass.progress.percent} />
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row">
              {startLessonId ? (
                <Button
                  render={
                    <Link
                      href={paths.masterclasses.lesson(
                        masterclass.slug,
                        startLessonId,
                      )}
                    />
                  }
                  size="lg"
                  className="bg-studio-thread text-white hover:bg-studio-thread/90"
                >
                  <Play data-icon="inline-start" />
                  {masterclass.access.hasFullAccess ? t("watch") : t("start")}
                </Button>
              ) : null}
              {masterclass.priceCents === 0 && !masterclass.access.enrolled ? (
                masterclass.isReleased ? (
                  <EnrollFreeButton masterclassId={masterclass.id} />
                ) : releaseDate ? (
                  <p className="text-sm text-muted-foreground">
                    {t("releaseAt", { date: releaseDate })}
                  </p>
                ) : null
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {!masterclass.access.hasFullAccess && masterclass.access.canBuy ? (
        <section className="grid gap-6 rounded-[1.75rem] border border-studio-gold/50 bg-[linear-gradient(135deg,rgba(216,180,106,0.22),rgba(247,242,232,0.96))] p-6 sm:p-8 lg:grid-cols-[1fr_420px]">
          <div className="space-y-3">
            <h2 className="font-display text-3xl text-studio-ink">
              {t("buyTitle")}
            </h2>
            <p className="max-w-2xl leading-7 text-muted-foreground">
              {t("buyDescription")}
            </p>
            {masterclass.boostyUrl ? (
              <Button
                render={
                  <a
                    href={masterclass.boostyUrl}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
                size="lg"
                className="bg-studio-ink text-white hover:bg-studio-ink/90"
              >
                {t("buy")}
                <ExternalLink data-icon="inline-end" />
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("buyUnavailable")}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/72 p-5">
            <p className="mb-4 text-sm font-medium text-studio-ink">
              {t("alreadyBought")}
            </p>
            <ActivationCodeForm compact />
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <div className="space-y-6">
          <section className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <BookOpen className="size-5 text-studio-thread" />
              <h2 className="font-display text-3xl text-studio-ink">
                {t("about")}
              </h2>
            </div>
            <p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground">
              {masterclass.description}
            </p>
          </section>

          {masterclass.whatYouLearn.length > 0 ? (
            <section className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-6 sm:p-8">
              <h2 className="font-display text-3xl text-studio-ink">
                {t("learn")}
              </h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {masterclass.whatYouLearn.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-6">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-studio-thread" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {masterclass.materials.length > 0 ? (
            <section className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-6 sm:p-8">
              <h2 className="font-display text-3xl text-studio-ink">
                {t("materials")}
              </h2>
              <ul className="mt-5 grid gap-2 text-sm leading-6 text-muted-foreground">
                {masterclass.materials.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-studio-gold" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <section className="rounded-[1.75rem] bg-studio-ink p-5 text-white shadow-[0_18px_60px_rgba(23,35,31,0.2)] sm:p-6">
            <h2 className="font-display text-3xl">{t("curriculum")}</h2>
            <div className="mt-5">
              <LessonList masterclass={masterclass} dark />
            </div>
          </section>

          {masterclass.brief ? (
            <section className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-6">
              <h2 className="font-display text-3xl text-studio-ink">
                {t("briefTitle")}
              </h2>
              {masterclass.brief.howTo ? (
                <div className="mt-4">
                  <h3 className="font-medium">{t("briefHowTo")}</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                    {masterclass.brief.howTo}
                  </p>
                </div>
              ) : null}
              {masterclass.brief.files.length > 0 ? (
                <div className="mt-5">
                  <h3 className="font-medium">{t("briefFiles")}</h3>
                  <div className="mt-3 space-y-2">
                    {masterclass.brief.files.map((file) => (
                      <a
                        key={file.url}
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-studio-line bg-white px-4 py-3 text-sm transition-colors hover:bg-studio-thread-soft/40"
                      >
                        <span>{file.label}</span>
                        <Download className="size-4 text-studio-thread" />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {masterclass.supportChatUrl ? (
            <section className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-6">
              <Button
                render={
                  <a
                    href={masterclass.supportChatUrl}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
                variant="outline"
                className="w-full border-studio-line"
              >
                <MessageCircle data-icon="inline-start" />
                {t("supportChat")}
              </Button>
            </section>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
