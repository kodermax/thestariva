import type { RouterOutputs } from "@thestariva/api";
import { paths } from "@thestariva/config";
import { Badge, Button, cn } from "@thestariva/ui";
import { ArrowRight, LockKeyhole, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Link } from "~/i18n/navigation";
import {
  formatDate,
  formatDuration,
  formatLessonsCount,
  formatPrice,
} from "./format";

type CatalogMasterclass = RouterOutputs["masterclass"]["catalog"][number];

function CoverImage({
  masterclass,
  className,
}: {
  masterclass: CatalogMasterclass;
  className?: string;
}) {
  if (!masterclass.coverUrl) {
    return (
      <div
        className={cn(
          "studio-weave flex items-center justify-center bg-studio-thread-soft",
          className,
        )}
      >
        <span className="font-display text-5xl text-studio-thread/40">∿</span>
      </div>
    );
  }

  return (
    <Image
      src={masterclass.coverUrl}
      alt=""
      fill
      sizes="(min-width: 1024px) 240px, 100vw"
      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
}

export function MasterclassCard({
  masterclass,
  priority = false,
}: {
  masterclass: CatalogMasterclass;
  priority?: boolean;
}) {
  const t = useTranslations("Student.catalog");
  const detailHref = paths.masterclasses.detail(masterclass.slug);
  const owned = masterclass.access === "owned";
  const free = masterclass.priceCents === 0;
  const releaseDate = formatDate(masterclass.releaseAt);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-[1.75rem] border border-studio-line bg-studio-cotton shadow-[0_18px_60px_rgba(23,35,31,0.08)]",
        priority && "lg:col-span-2",
      )}
    >
      <div
        className={cn("grid h-full", priority && "md:grid-cols-[0.9fr_1.1fr]")}
      >
        <Link
          href={detailHref}
          className="relative block min-h-52 overflow-hidden bg-studio-thread-soft"
          aria-label={masterclass.title}
        >
          <CoverImage masterclass={masterclass} />
          <div className="absolute inset-0 bg-linear-to-t from-studio-ink/35 via-transparent to-transparent" />
          {masterclass.featured ? (
            <Badge className="absolute top-4 left-4 border-0 bg-studio-gold text-studio-ink">
              <Sparkles />
              {t("featured")}
            </Badge>
          ) : null}
        </Link>

        <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>{t(`levels.${masterclass.level}`)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatLessonsCount(masterclass.lessonsCount)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(masterclass.totalDurationSec)}</span>
          </div>

          <div className="space-y-2">
            <Link href={detailHref} className="block hover:underline">
              <h3 className="font-display text-2xl leading-tight text-studio-ink">
                {masterclass.title}
              </h3>
            </Link>
            {masterclass.subtitle ? (
              <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                {masterclass.subtitle}
              </p>
            ) : null}
          </div>

          {owned ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {t("progress", {
                    done: masterclass.progress.completedLessons,
                    total: masterclass.progress.totalLessons,
                  })}
                </span>
                <span className="font-medium text-studio-thread">
                  {masterclass.progress.percent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-studio-thread-soft">
                <div
                  className="h-full w-(--progress) rounded-full bg-studio-thread transition-[width]"
                  style={
                    {
                      "--progress": `${masterclass.progress.percent}%`,
                    } as CSSProperties
                  }
                />
              </div>
            </div>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
            {owned || free ? (
              <Button
                render={<Link href={detailHref} />}
                className="bg-studio-thread text-white hover:bg-studio-thread/90"
              >
                <Play data-icon="inline-start" />
                {owned ? t("continue") : t("watchFree")}
              </Button>
            ) : (
              <Button
                render={<Link href={detailHref} />}
                variant="outline"
                className="border-studio-thread text-studio-thread hover:bg-studio-thread-soft"
              >
                <LockKeyhole data-icon="inline-start" />
                {t("details")}
              </Button>
            )}

            <div className="ml-auto flex items-center gap-2">
              {!masterclass.isReleased && releaseDate ? (
                <Badge
                  variant="outline"
                  className="border-studio-gold text-studio-ink"
                >
                  {t("fromDate", { date: releaseDate })}
                </Badge>
              ) : null}
              <span className="font-medium text-studio-ink">
                {formatPrice(masterclass.priceCents, masterclass.currency)}
              </span>
              <ArrowRight className="size-4 text-studio-thread opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
