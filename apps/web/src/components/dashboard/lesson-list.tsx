import { cn } from "@thestariva/ui";
import { CheckCircle2, LockKeyhole, PlayCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { formatDuration } from "~/lib/masterclasses";
import type { WatchMasterclass } from "~/lib/watch.server";

export function lessonHref(slug: string, lessonId: string) {
  return `/dashboard/masterclasses/${encodeURIComponent(
    slug,
  )}/lessons/${encodeURIComponent(lessonId)}` as const;
}

export function LessonList({
  masterclass,
  currentLessonId,
  dark = false,
  locale,
}: {
  masterclass: WatchMasterclass;
  currentLessonId?: string;
  dark?: boolean;
  locale: string;
}) {
  const t = useTranslations("Watch");

  return (
    <div className="space-y-1">
      {masterclass.lessons.map((lesson) => {
        const href = lessonHref(masterclass.slug, lesson.id);
        const active = lesson.id === currentLessonId;
        const content = (
          <>
            <span
              className={cn(
                "mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border",
                lesson.completed
                  ? "border-primary bg-primary text-primary-foreground"
                  : dark
                    ? "border-white/15 bg-white/8 text-white/70"
                    : "border-border bg-background text-primary",
              )}
            >
              {lesson.completed ? (
                <CheckCircle2 className="size-4" />
              ) : lesson.locked ? (
                <LockKeyhole className="size-3.5" />
              ) : (
                <PlayCircle className="size-4" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "font-medium",
                    dark ? "text-white" : "text-foreground",
                  )}
                >
                  {lesson.title}
                </span>
                {lesson.free && !masterclass.hasFullAccess ? (
                  <span className="rounded-full border border-brass px-2 py-0.5 text-[11px] text-brass">
                    {t("freePreview")}
                  </span>
                ) : null}
                {lesson.completed ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                    {t("completed")}
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-1 block text-xs",
                  dark ? "text-white/50" : "text-muted-foreground",
                )}
              >
                {t("lesson", { number: lesson.number })} ·{" "}
                {lesson.durationSec
                  ? formatDuration(lesson.durationSec, locale)
                  : "—"}
                {lesson.videoStatus === "processing"
                  ? ` · ${t("processing")}`
                  : ""}
                {lesson.locked && !lesson.free ? ` · ${t("locked")}` : ""}
              </span>
            </span>
          </>
        );

        return (
          <div key={lesson.id}>
            {lesson.canWatch ? (
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex gap-3 rounded-[0.35rem] p-3 transition-colors",
                  active
                    ? dark
                      ? "bg-white/12"
                      : "bg-muted"
                    : dark
                      ? "hover:bg-white/8"
                      : "hover:bg-muted/70",
                )}
              >
                {content}
              </Link>
            ) : (
              <div className="flex gap-3 rounded-[0.35rem] p-3 opacity-70">
                {content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
