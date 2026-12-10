import { paths } from "@thestariva/config";
import { Badge, Button, Skeleton } from "@thestariva/ui";
import { ArrowRight, Play, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteHeader } from "~/components/layout";
import { ActivationCodeForm } from "~/components/student/activation-code-form";
import { ContinueWatching } from "~/components/student/continue-watching";
import {
  formatDuration,
  formatMasterclassesCount,
} from "~/components/student/format";
import { MasterclassCard } from "~/components/student/masterclass-card";
import { Link } from "~/i18n/navigation";
import { buildMetadata } from "~/lib/seo";
import { api } from "~/orpc/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Student.dashboard" });
  const meta = await getTranslations({ locale, namespace: "Metadata" });
  return buildMetadata({
    locale,
    path: "",
    title: t("title"),
    description: meta("description"),
    noIndex: true,
  });
}

export default function StudentStudioPage() {
  const t = useTranslations("Student.dashboard");

  return (
    <>
      <SiteHeader title={t("title")} />
      <div className="min-h-full bg-studio-paper">
        <Suspense fallback={<StudioSkeleton />}>
          <StudioContent />
        </Suspense>
      </div>
    </>
  );
}

function StudioSkeleton() {
  return (
    <div className="space-y-8 px-4 py-6 lg:px-8">
      <Skeleton className="h-72 rounded-4xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-[1.75rem]" />
        <Skeleton className="h-56 rounded-[1.75rem]" />
      </div>
    </div>
  );
}

async function StudioContent() {
  const t = await getTranslations("Student.dashboard");
  const [user, catalog, history] = await Promise.all([
    api.user.me(),
    api.masterclass.catalog(),
    api.masterclass.watchHistory(),
  ]);

  const owned = catalog.filter((item) => item.enrolled);
  const continueItem =
    owned
      .filter((item) => item.progress.nextLessonId)
      .sort((a, b) => {
        const aTime = a.progress.lastViewedAt?.getTime() ?? 0;
        const bTime = b.progress.lastViewedAt?.getTime() ?? 0;
        return bTime - aTime;
      })[0] ?? null;
  const completedLessons = owned.reduce(
    (total, item) => total + item.progress.completedLessons,
    0,
  );
  const availableSeconds = catalog
    .filter(
      (item) => item.isReleased && (item.enrolled || item.priceCents === 0),
    )
    .reduce((total, item) => total + item.totalDurationSec, 0);
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 lg:px-8 lg:py-8">
      <section className="relative overflow-hidden rounded-4xl bg-studio-ink text-white shadow-[0_28px_90px_rgba(23,35,31,0.24)]">
        <div className="studio-weave absolute inset-0 opacity-[0.08]" />
        <div className="absolute -top-24 -right-24 size-72 rounded-full border-[28px] border-studio-thread/35" />
        <div className="absolute -bottom-32 left-1/3 size-56 rounded-full border-[22px] border-studio-gold/25" />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_390px] lg:p-10">
          <div className="flex flex-col justify-between gap-10">
            <div className="max-w-2xl space-y-5">
              <Badge className="border-white/15 bg-white/10 text-white">
                {t("title")}
              </Badge>
              <div className="space-y-4">
                <h1 className="font-display text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
                  {firstName
                    ? t("greeting", { name: firstName })
                    : t("greetingFallback")}
                </h1>
                <p className="max-w-xl text-base leading-7 text-white/72 sm:text-lg">
                  {t("intro")}
                </p>
              </div>
            </div>

            <dl className="grid max-w-2xl grid-cols-3 gap-3 border-t border-white/12 pt-5">
              <div>
                <dt className="text-xs text-white/55">{t("statsOwned")}</dt>
                <dd className="font-display text-3xl">{owned.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/55">{t("statsCompleted")}</dt>
                <dd className="font-display text-3xl">{completedLessons}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/55">{t("statsMinutes")}</dt>
                <dd className="font-display text-3xl">
                  {Math.round(availableSeconds / 60)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-3xl border border-white/12 bg-studio-cotton p-5 text-studio-ink shadow-2xl sm:p-6">
            <div className="space-y-2">
              <h2 className="font-display text-2xl">{t("activationTitle")}</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {t("activationDescription")}
              </p>
            </div>
            <div className="mt-5">
              <ActivationCodeForm />
            </div>
          </div>
        </div>
      </section>

      <section className="thread-rail rounded-[1.75rem] border border-studio-line bg-studio-cotton p-5 pl-12 shadow-[0_16px_50px_rgba(23,35,31,0.06)] sm:p-6 sm:pl-14">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-3xl text-studio-ink">
              {t("continueTitle")}
            </h2>
            {continueItem ? (
              <div className="mt-3 flex flex-col gap-1">
                <p className="font-medium text-studio-ink">
                  {continueItem.title}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("lesson")} · {continueItem.progress.nextLessonTitle}
                  {continueItem.progress.resumePositionSec > 0
                    ? ` · ${t("resumeAt", {
                        time: formatDuration(
                          continueItem.progress.resumePositionSec,
                        ),
                      })}`
                    : ""}
                </p>
              </div>
            ) : (
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                {t("continueEmpty")}
              </p>
            )}
          </div>

          {continueItem?.coverUrl ? (
            <div className="relative hidden h-28 w-44 overflow-hidden rounded-2xl lg:block">
              <Image
                src={continueItem.coverUrl}
                alt=""
                fill
                sizes="176px"
                className="object-cover"
              />
            </div>
          ) : null}

          {continueItem?.progress.nextLessonId ? (
            <Button
              render={
                <Link
                  href={paths.masterclasses.lesson(
                    continueItem.slug,
                    continueItem.progress.nextLessonId,
                  )}
                />
              }
              size="lg"
              className="bg-studio-thread text-white hover:bg-studio-thread/90"
            >
              <Play data-icon="inline-start" />
              {t("continueTitle")}
            </Button>
          ) : (
            <Button
              render={<a href="#catalog" />}
              size="lg"
              variant="outline"
              className="border-studio-thread text-studio-thread"
            >
              <Plus data-icon="inline-start" />
              {t("continueEmptyAction")}
            </Button>
          )}
        </div>
      </section>

      <ContinueWatching items={history} />

      <section className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl text-studio-ink">
              {t("libraryTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("libraryDescription")}
            </p>
          </div>
          <span className="text-sm text-studio-thread">
            {owned.length > 0 ? formatMasterclassesCount(owned.length) : null}
          </span>
        </div>

        {owned.length > 0 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {owned.map((masterclass, index) => (
              <MasterclassCard
                key={masterclass.id}
                masterclass={masterclass}
                priority={index === 0 && owned.length % 2 === 1}
              />
            ))}
          </div>
        ) : (
          <div className="studio-weave rounded-[1.75rem] border border-studio-line border-dashed bg-studio-cotton p-8 text-center">
            <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
              {t("libraryEmpty")}
            </p>
          </div>
        )}
      </section>

      <section id="catalog" className="space-y-5 scroll-mt-6">
        <div>
          <h2 className="font-display text-3xl text-studio-ink">
            {t("catalogTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("catalogDescription")}
          </p>
        </div>
        {catalog.length > 0 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {catalog.map((masterclass, index) => (
              <MasterclassCard
                key={masterclass.id}
                masterclass={masterclass}
                priority={index === 0 && catalog.length % 2 === 1}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-studio-line bg-studio-cotton p-8 text-muted-foreground">
            {t("emptyCatalog")}
          </div>
        )}
      </section>

      <div className="flex justify-center pb-4">
        <Link
          href={paths.settings.profile}
          className="inline-flex items-center gap-2 text-sm text-studio-thread hover:underline"
        >
          {user?.email}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
