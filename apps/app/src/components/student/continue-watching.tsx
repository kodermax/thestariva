import type { RouterOutputs } from "@thestariva/api";
import { paths } from "@thestariva/config";
import { cn } from "@thestariva/ui";
import { CheckCircle2, PlayCircle } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { formatClock, formatDuration } from "~/components/student/format";
import { Link } from "~/i18n/navigation";

type HistoryItem = RouterOutputs["masterclass"]["watchHistory"][number];

function ContinueCard({ item }: { item: HistoryItem }) {
  const t = useTranslations("Student.continueWatching");
  const href = {
    pathname: paths.masterclasses.lesson(item.slug, item.lessonId),
    query: { playback: item.completed ? "replay" : "resume" },
  };

  return (
    <Link
      href={href}
      className="group flex w-[248px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-studio-line bg-studio-cotton shadow-[0_10px_36px_rgba(23,35,31,0.07)] transition-shadow hover:shadow-[0_16px_50px_rgba(23,35,31,0.14)] sm:w-[280px] lg:w-auto"
    >
      <div className="relative aspect-video overflow-hidden bg-studio-thread-soft">
        {item.coverUrl ? (
          <Image
            src={item.coverUrl}
            alt=""
            fill
            sizes="280px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="studio-weave flex h-full items-center justify-center">
            <span className="font-display text-4xl text-studio-thread/40">
              ∿
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-studio-ink/45 via-transparent to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
          <PlayCircle className="size-12 text-white drop-shadow-lg" />
        </div>
        {item.completed ? (
          <span className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-studio-thread px-2 py-0.5 text-[11px] font-medium text-white">
            <CheckCircle2 className="size-3" />
            {t("completed")}
          </span>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
          <div
            className={cn(
              "h-full",
              item.completed ? "bg-studio-thread" : "bg-studio-gold",
            )}
            style={{ width: `${item.completed ? 100 : item.percent}%` }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <span className="line-clamp-2 font-medium leading-snug text-studio-ink">
          {item.lessonTitle}
        </span>
        <span className="line-clamp-1 text-xs text-muted-foreground">
          {item.masterclassTitle}
        </span>
        <span className="mt-1.5 text-xs text-studio-thread">
          {item.completed
            ? t("watchAgain")
            : item.positionSec > 0
              ? t("resumeAt", { time: formatClock(item.positionSec) })
              : t("start")}
          {item.durationSec ? ` · ${formatDuration(item.durationSec)}` : ""}
        </span>
      </div>
    </Link>
  );
}

export function ContinueWatching({ items }: { items: HistoryItem[] }) {
  const t = useTranslations("Student.continueWatching");
  if (items.length === 0) return null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-display text-3xl text-studio-ink">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0">
        {items.slice(0, 8).map((item) => (
          <ContinueCard key={item.lessonId} item={item} />
        ))}
      </div>
    </section>
  );
}
