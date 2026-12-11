import { ArrowLeft, Play } from "lucide-react";
import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { LessonList, lessonHref } from "~/components/dashboard/lesson-list";
import { Link, redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { getWatchMasterclass } from "~/lib/watch.server";
import { StudioDestination } from "../../../../studio-destination";

type DetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({
  params,
}: DetailPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Watch" });
  return {
    title: t("metadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default function DashboardMasterclassPage({ params }: DetailPageProps) {
  return (
    <StudioDestination>
      <Suspense fallback={<DetailSkeleton />}>
        <DetailContent params={params} />
      </Suspense>
    </StudioDestination>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid max-w-4xl gap-6" aria-hidden="true">
      <div className="h-24 animate-pulse rounded-[0.35rem] bg-muted" />
      <div className="h-96 animate-pulse rounded-[0.35rem] bg-muted" />
    </div>
  );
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
  // Continue where the student stopped: the first unfinished watchable
  // lesson, or the first watchable one when everything is done.
  const startLesson =
    masterclass.lessons.find(
      (lesson) => lesson.canWatch && !lesson.completed,
    ) ?? masterclass.lessons.find((lesson) => lesson.canWatch);

  return (
    <div className="grid max-w-4xl gap-[clamp(1.8rem,4vw,3rem)]">
      <section className="grid gap-4">
        <Link href="/dashboard" className="studio-text-link">
          <ArrowLeft aria-hidden="true" />
          {t("backToDashboard")}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid max-w-2xl gap-2">
            <h1 className="studio-destination-title">{masterclass.title}</h1>
            <p className="text-[0.9rem] text-muted-foreground">
              {t("lessonsProgress", {
                completed: completedCount,
                total: masterclass.lessons.length,
              })}
            </p>
          </div>
          {startLesson ? (
            <Link
              href={lessonHref(masterclass.slug, startLesson.id)}
              className="studio-button studio-primary"
            >
              <Play aria-hidden="true" />
              {completedCount > 0 ? t("continue") : t("start")}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 border border-border bg-muted/50 p-[clamp(1rem,2.5vw,1.6rem)]">
        <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
          {t("curriculum")}
        </h2>
        <LessonList masterclass={masterclass} locale={locale} />
      </section>
    </div>
  );
}
