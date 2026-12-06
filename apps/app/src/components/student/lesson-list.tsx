import type { RouterOutputs } from "@thestariva/api";
import { paths } from "@thestariva/config";
import { Badge, cn } from "@thestariva/ui";
import { CheckCircle2, LockKeyhole, PlayCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { formatDuration } from "./format";

type Detail = RouterOutputs["masterclass"]["bySlug"];

export function LessonList({
  masterclass,
  currentLessonId,
  dark = false,
}: {
  masterclass: Detail;
  currentLessonId?: string;
  dark?: boolean;
}) {
  const t = useTranslations("Student.detail");

  return (
    <div className="thread-rail space-y-1">
      {masterclass.lessons.map((lesson) => {
        const href = paths.masterclasses.lesson(masterclass.slug, lesson.id);
        const active = lesson.id === currentLessonId;
        const content = (
          <>
            <span
              className={cn(
                "mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border",
                lesson.completed
                  ? "border-studio-thread bg-studio-thread text-white"
                  : dark
                    ? "border-white/15 bg-white/8 text-white/70"
                    : "border-studio-line bg-white text-studio-thread",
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
                    dark ? "text-white" : "text-studio-ink",
                  )}
                >
                  {lesson.title}
                </span>
                {lesson.free && !masterclass.access.hasFullAccess ? (
                  <Badge
                    variant="outline"
                    className="border-studio-gold text-[11px]"
                  >
                    {t("freePreview")}
                  </Badge>
                ) : null}
                {lesson.completed ? (
                  <Badge className="border-0 bg-studio-thread text-[11px] text-white">
                    {t("completed")}
                  </Badge>
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-1 block text-xs",
                  dark ? "text-white/50" : "text-muted-foreground",
                )}
              >
                {t("lesson", { number: lesson.number })} ·{" "}
                {formatDuration(lesson.durationSec)}
                {lesson.videoStatus === "processing"
                  ? ` · ${t("processing")}`
                  : ""}
                {lesson.locked && !lesson.free ? ` · ${t("locked")}` : ""}
              </span>
            </span>
          </>
        );

        return (
          <div key={lesson.id} className="thread-knot">
            {lesson.canWatch ? (
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex gap-3 rounded-2xl p-3 transition-colors",
                  active
                    ? dark
                      ? "bg-white/12"
                      : "bg-studio-thread-soft"
                    : dark
                      ? "hover:bg-white/8"
                      : "hover:bg-white",
                )}
              >
                {content}
              </Link>
            ) : (
              <div className="flex gap-3 rounded-2xl p-3 opacity-70">
                {content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
