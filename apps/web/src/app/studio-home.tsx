"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  cn,
} from "@thestariva/ui";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Heart,
  ImageOff,
  Search,
  X,
} from "lucide-react";
import Image, { type ImageProps } from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, ViewTransition } from "react";
import { Link } from "~/i18n/navigation";

import {
  type CatalogMasterclass,
  formatDuration,
  formatPrice,
} from "~/lib/masterclasses";
import { useDeviceSelection } from "~/lib/use-device-list";

const difficultyLabelKeys = {
  beginner: "difficultyBeginner",
  intermediate: "difficultyIntermediate",
  advanced: "difficultyAdvanced",
} as const;

const heroImageClass =
  "absolute inset-0 isolate overflow-hidden studio-image-backdrop";
const featuredActionButtonClass =
  "grid size-11 cursor-pointer touch-manipulation place-items-center rounded-full bg-background text-foreground hover:bg-clay active:bg-muted motion-safe:transition-colors [&_svg]:size-5";

export function StudioProductImage({
  alt,
  src,
  sizes,
  className,
  imageClassName,
  preload,
}: {
  alt: string;
  src: string | null;
  sizes: string;
  className?: string;
  imageClassName?: string;
  preload?: boolean;
}) {
  return (
    <div
      className={cn(
        "studio-image-backdrop relative isolate overflow-hidden",
        className,
      )}
    >
      <StudioImage
        src={src ?? ""}
        alt={alt}
        className={cn("object-contain", imageClassName)}
        sizes={sizes}
        preload={preload}
      />
    </div>
  );
}

export function StudioImage({ alt, src, className, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"]>();
  if (!src || failedSource === src) {
    return (
      <span
        className="absolute inset-0 grid place-items-center text-sage/55"
        role="img"
        aria-label={alt || undefined}
        aria-hidden={!alt}
      >
        {alt ? <span className="sr-only">{alt}</span> : null}
        <ImageOff aria-hidden="true" className="size-8" />
      </span>
    );
  }
  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      fill
      className={cn("object-cover", className)}
      onError={() => setFailedSource(src)}
      unoptimized={process.env.NODE_ENV === "development"}
    />
  );
}

export function RegionalNotice({ isRuVisitor }: { isRuVisitor: boolean }) {
  const t = useTranslations("RegionalNotice");
  const [dismissed, setDismissed] = useState(false);
  if (!isRuVisitor || dismissed) return null;
  return (
    <aside
      className="flex items-center justify-center gap-3 bg-muted px-4 py-1.5 text-[0.82rem]"
      aria-label={t("label")}
    >
      <p>
        {t("text")}{" "}
        <a
          href="https://stariva.ru"
          className="underline underline-offset-[0.2em]"
        >
          {t("link")}
        </a>
      </p>
      <button
        type="button"
        aria-label={t("dismiss")}
        className="cursor-pointer p-1.5"
        onClick={() => setDismissed(true)}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  );
}

export function FeaturedProjects({ items }: { items: CatalogMasterclass[] }) {
  const t = useTranslations("Home");
  const locale = useLocale();
  // Featured masterclasses first, then fill up to three with the rest.
  const featuredTutorials = [...items]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);
  const [slide, setSlide] = useState({ index: 0, previous: 0, direction: 0 });
  const { index, direction } = slide;
  const count = featuredTutorials.length;
  const tutorial = featuredTutorials[index] ?? featuredTutorials[0];

  function showProject(offset: number) {
    setSlide((current) => ({
      index: (current.index + offset + count) % count,
      previous: current.index,
      direction: offset,
    }));
  }

  return (
    <figure
      className="relative isolate flex min-w-0 items-end max-[760px]:aspect-square min-[761px]:min-h-[min(46vw,40rem)]"
      aria-label={t("featuredGroup")}
    >
      <div className={heroImageClass}>
        {direction !== 0 && (
          <StudioImage
            src={
              featuredTutorials[slide.previous]?.coverUrl ??
              "/images/hero-macrame.jpg"
            }
            alt=""
            sizes="(max-width: 760px) 94vw, 48vw"
          />
        )}
        <div
          key={tutorial?.slug ?? "studio"}
          className={cn(
            "absolute inset-0 studio-image-backdrop",
            direction !== 0 &&
              "motion-safe:animate-[studio-uncover_420ms_var(--studio-ease)_both]",
            direction === -1 && "[--studio-inset:0_100%_0_0]",
          )}
        >
          <StudioImage
            src={tutorial?.coverUrl ?? "/images/hero-macrame.jpg"}
            alt={tutorial?.title ?? ""}
            className={cn(
              direction === 0 &&
                "motion-safe:animate-[studio-macro_2.6s_var(--studio-ease)_both]",
            )}
            sizes="(max-width: 760px) 94vw, 48vw"
            preload={direction === 0}
          />
        </div>
      </div>
      {tutorial ? (
        <figcaption className="z-1 flex w-full items-end justify-between gap-3 bg-linear-to-t from-black/80 via-black/45 to-transparent p-[clamp(1.25rem,2.4vw,2.25rem)] pt-20 text-white [--ring:white]">
          <div className="grid min-w-0 gap-1" aria-live="polite">
            <span className="text-xs font-medium">
              {t("featuredLabel", { index: index + 1, count })}
            </span>
            <Link
              className="line-clamp-2 w-fit text-[clamp(1.12rem,2vw,1.6rem)] leading-tight font-semibold tracking-tight hover:underline after:absolute after:inset-0 [&_svg]:inline-block [&_svg]:size-[0.82em] max-[580px]:[&_svg]:hidden"
              href={`/tutorials/${tutorial.slug}`}
              transitionTypes={["studio-nav"]}
            >
              {tutorial.title} <ArrowUpRight aria-hidden="true" />
            </Link>
            <p className="text-[0.95rem] font-[650] tracking-[-0.015em]">
              {tutorial.priceCents === 0
                ? t("priceFree")
                : formatPrice(tutorial.priceCents, tutorial.currency, locale)}
            </p>
          </div>
          {count > 1 && (
            <div className="relative flex gap-2">
              <button
                type="button"
                className={featuredActionButtonClass}
                aria-label={t("previousFeatured")}
                onClick={() => showProject(-1)}
              >
                <ArrowLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className={featuredActionButtonClass}
                aria-label={t("nextFeatured")}
                onClick={() => showProject(1)}
              >
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          )}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function TutorialGrid({ items }: { items: CatalogMasterclass[] }) {
  const t = useTranslations("Home");
  const tools = useTranslations("StudioTools");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [free, setFree] = useState(false);
  const [saved, setSaved] = useState(false);
  const favorites = useDeviceSelection("favorites");
  const search = query.trim().toLocaleLowerCase(locale);
  const results = items.filter(
    (item) =>
      (!level || item.level === level) &&
      (!free || item.priceCents === 0) &&
      (!saved || favorites.selected.has(item.slug)) &&
      (!search ||
        [item.title, item.subtitle, item.description, ...item.materials].some(
          (text) => text.toLocaleLowerCase(locale).includes(search),
        )),
  );
  const filterClass =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

  return (
    <section
      className="studio-shell pt-[clamp(2.5rem,4vw,4rem)] pb-20"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div
        className="mb-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-2"
        data-studio-reveal=""
      >
        <h2 id="tutorial-title" className="studio-h2">
          {t("catalogTitle")}
        </h2>
        <p
          className="py-[0.35rem] text-[0.85rem] text-muted-foreground"
          role="status"
        >
          {t("masterclassCount", { count: results.length })}
        </p>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <label className="flex min-h-12 min-w-0 basis-full items-center gap-3 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-ring md:flex-1">
          <Search className="size-5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            className="w-full min-w-0 text-base outline-none placeholder:text-muted-foreground"
            aria-label={tools("search")}
            placeholder={tools("search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label={tools("levels")}
          className="min-h-12 max-w-full rounded-full border border-border bg-background px-4 text-base max-sm:w-full"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          <option value="">{tools("levels")}</option>
          {Object.entries(difficultyLabelKeys).map(([value, key]) => (
            <option key={value} value={value}>
              {t(key)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={filterClass}
          aria-pressed={free}
          onClick={() => setFree(!free)}
        >
          {t("priceFree")}
        </button>
        <button
          type="button"
          className={filterClass}
          aria-pressed={saved}
          onClick={() => setSaved(!saved)}
        >
          <Heart className="size-4" aria-hidden="true" />
          {tools("saved")}
        </button>
      </div>
      {favorites.failed && (
        <p role="alert" className="mb-4 text-sm text-red-800">
          {tools("failed")}
        </p>
      )}
      {saved && (
        <p className="mb-4 text-sm text-muted-foreground">{tools("local")}</p>
      )}
      {!results.length && items.length > 0 && (
        <div className="grid justify-items-center gap-4 rounded-3xl bg-muted p-8 text-center">
          <p>
            {saved && !items.some((item) => favorites.selected.has(item.slug))
              ? tools("saveHint")
              : tools("noResults")}
          </p>
          <button
            type="button"
            className="studio-button studio-dark"
            onClick={() => {
              setQuery("");
              setFree(false);
              setSaved(false);
              setLevel("");
            }}
          >
            {tools("reset")}
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-x-[clamp(1.25rem,2.5vw,2.2rem)] gap-y-[clamp(2.75rem,5vw,4.5rem)] min-[581px]:grid-cols-2 min-[861px]:grid-cols-3">
        {results.map((tutorial) => {
          const favorite = favorites.selected.has(tutorial.slug);
          return (
            <article
              className="studio-card group/card relative flex flex-col [--studio-press-scale:0.986] has-focus-visible:outline-2 has-focus-visible:outline-offset-5 has-focus-visible:outline-ring motion-safe:has-[.studio-card-link:active]:scale-[0.986] motion-safe:has-[.studio-card-link:active]:duration-90"
              key={tutorial.slug}
              data-studio-reveal=""
            >
              <button
                type="button"
                aria-label={tools("favorite", { title: tutorial.title })}
                aria-pressed={favorite}
                onClick={() => favorites.toggle(tutorial.slug)}
                className="absolute right-3 top-3 z-1 grid size-11 place-items-center rounded-full bg-background shadow-sm hover:bg-clay aria-pressed:bg-clay"
              >
                <Heart
                  className="size-5"
                  fill={favorite ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
              <figure>
                <ViewTransition
                  name={`studio-cover-${tutorial.slug}`}
                  default="none"
                  share={{
                    "studio-cover": "studio-cover-morph",
                    default: "none",
                  }}
                >
                  <StudioProductImage
                    src={tutorial.coverUrl}
                    alt={tutorial.title}
                    className="aspect-4/5 rounded-3xl"
                    imageClassName="object-cover motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease) motion-safe:group-hover/card:scale-[1.035] motion-safe:group-focus-within/card:scale-[1.035]"
                    sizes="(max-width: 580px) 94vw, (max-width: 860px) 46vw, 410px"
                  />
                </ViewTransition>
              </figure>
              <div className="flex flex-1 flex-col items-start gap-3 pt-5">
                <p className="flex flex-wrap items-center gap-[0.38rem] text-[0.75rem] font-medium text-muted-foreground [&_svg]:size-[0.9rem]">
                  {t(difficultyLabelKeys[tutorial.level])}
                  <span aria-hidden="true">·</span>
                  <Clock3 aria-hidden="true" />{" "}
                  {formatDuration(tutorial.durationSec, locale)}{" "}
                  <span aria-hidden="true">·</span>{" "}
                  {tutorial.hasPdf
                    ? t("lessonsPdf", { count: tutorial.lessonsCount })
                    : t("lessons", { count: tutorial.lessonsCount })}
                </p>
                <h3 className="studio-h3">{tutorial.title}</h3>
                <p className="line-clamp-3 text-[0.9rem] leading-[1.62] text-muted-foreground">
                  {tutorial.description}
                </p>
                <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-[0.65rem] border-t border-border pt-[0.9rem]">
                  <p className="font-serif text-[1.5rem] leading-none font-[560] tracking-tight">
                    {tutorial.priceCents === 0
                      ? t("priceFree")
                      : formatPrice(
                          tutorial.priceCents,
                          tutorial.currency,
                          locale,
                        )}
                  </p>
                  <Link
                    className="studio-text-link studio-card-link touch-manipulation after:absolute after:inset-0 [--studio-press-scale:0.96]"
                    href={`/tutorials/${tutorial.slug}`}
                    transitionTypes={["studio-nav", "studio-cover"]}
                    aria-label={t("viewClassWithTitle", {
                      title: tutorial.title,
                    })}
                  >
                    {t("viewClass")}{" "}
                    <span className="grid size-9 place-items-center rounded-full border border-border transition-colors duration-200 group-hover/card:border-primary group-hover/card:bg-primary group-hover/card:text-primary-foreground group-focus-within/card:border-primary group-focus-within/card:bg-primary group-focus-within/card:text-primary-foreground">
                      <ArrowUpRight
                        aria-hidden="true"
                        className="motion-safe:transition-transform motion-safe:duration-230 motion-safe:ease-(--studio-ease) motion-safe:group-hover/card:translate-x-[0.15rem]"
                      />
                    </span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function StudioFaq() {
  const t = useTranslations("Home");
  const questions = [
    { question: t("questionPayment"), answer: t("answerPayment") },
    { question: t("questionMeasurements"), answer: t("answerMeasurements") },
    { question: t("questionExpiry"), answer: t("answerExpiry") },
    { question: t("questionLevel"), answer: t("answerLevel") },
  ];

  return (
    <section
      className="studio-shell grid gap-6 border-t py-[clamp(3.75rem,7vw,7rem)] min-[761px]:grid-cols-[0.82fr_1.18fr] min-[761px]:gap-16"
      aria-labelledby="faq-title"
    >
      <div data-studio-reveal="">
        <h2 id="faq-title" className="studio-h2 mb-4">
          {t("faqTitle")}
        </h2>
        <p className="max-w-88 text-[0.94rem] leading-[1.7] text-muted-foreground">
          {t("faqIntro")}{" "}
          <a className="studio-text-link" href="mailto:info@thestariva.com">
            {t("writeToUs")} <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <Accordion className="border-t">
        {questions.map(({ question, answer }) => (
          <AccordionItem key={question} value={question} data-studio-reveal="">
            <AccordionTrigger className="min-h-[3.65rem] gap-4 px-[0.1rem] font-sans text-[0.98rem] font-[550] tracking-normal max-[640px]:min-h-[3.25rem] max-[640px]:pr-1 max-[640px]:text-[0.9rem]">
              {question}
            </AccordionTrigger>
            <AccordionContent className="leading-[1.65] text-muted-foreground">
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
