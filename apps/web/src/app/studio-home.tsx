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
  ImageOff,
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

const difficultyLabelKeys = {
  beginner: "difficultyBeginner",
  intermediate: "difficultyIntermediate",
  advanced: "difficultyAdvanced",
} as const;

const heroImageClass =
  "relative isolate aspect-[0.92] overflow-hidden rounded-[0.25rem] studio-image-backdrop max-[760px]:aspect-[0.86]";
const featuredActionButtonClass =
  "grid size-[2.45rem] cursor-pointer [--studio-press-scale:0.96] touch-manipulation place-items-center rounded-full border border-border bg-transparent hover:border-foreground active:bg-muted motion-safe:transition-[scale,background-color,color,border-color] motion-safe:duration-200 motion-safe:ease-(--studio-ease) motion-safe:active:scale-[0.96] motion-safe:active:duration-75 [&_svg]:size-4";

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
  const [index, setIndex] = useState(0);
  const count = featuredTutorials.length;
  const tutorial = featuredTutorials[index] ?? featuredTutorials[0];

  function showProject(offset: number) {
    setIndex((current) => (current + offset + count) % count);
  }

  return (
    <figure
      className="min-w-0 motion-safe:animate-[studio-rise_850ms_var(--studio-ease)_backwards] motion-safe:[animation-delay:120ms]"
      aria-label={t("featuredGroup")}
    >
      <div className={heroImageClass}>
        <StudioImage
          src="/images/hero-macrame.jpg"
          alt=""
          className="object-cover object-center motion-safe:animate-[studio-featured-in_550ms_var(--studio-ease)_both]"
          sizes="(max-width: 760px) 94vw, (max-width: 1360px) 48vw, 620px"
          preload
        />
      </div>
      {tutorial ? (
        <figcaption className="relative z-1 mx-[clamp(0.75rem,4vw,2rem)] -mt-[clamp(3.5rem,8vw,5.5rem)] border border-border bg-background/95 p-[clamp(0.85rem,2vw,1.15rem)] shadow-[0_1rem_2.5rem_rgb(36_31_25/9%)] backdrop-blur-sm">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-[0.9rem] max-[520px]:grid-cols-1">
            {tutorial.coverUrl ? (
              <StudioProductImage
                key={tutorial.slug}
                src={tutorial.coverUrl}
                alt=""
                className="aspect-4/5 w-[4.7rem] rounded-[0.2rem] max-[520px]:hidden"
                sizes="76px"
              />
            ) : null}
            <div className="grid min-w-0 gap-[0.4rem]" aria-live="polite">
              <span className="text-[0.72rem] font-[650] text-brass">
                {t("featuredLabel", { index: index + 1, count })}
              </span>
              <Link
                className="w-fit max-w-full font-serif text-[clamp(1.18rem,1.8vw,1.46rem)] leading-[1.12] font-[560] tracking-[-0.012em] hover:text-primary [&_svg]:ml-[0.3rem] [&_svg]:inline-block [&_svg]:size-[0.82em]"
                href={`/tutorials/${tutorial.slug}`}
                transitionTypes={["studio-nav"]}
              >
                {tutorial.title} <ArrowUpRight aria-hidden="true" />
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-[0.65rem]">
                <p className="text-[0.95rem] font-[650] tracking-[-0.015em]">
                  {tutorial.priceCents === 0
                    ? t("priceFree")
                    : formatPrice(
                        tutorial.priceCents,
                        tutorial.currency,
                        locale,
                      )}
                </p>
                {count > 1 && (
                  <div className="studio-featured-actions flex gap-[0.35rem]">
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
              </div>
            </div>
          </div>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function TutorialGrid({ items }: { items: CatalogMasterclass[] }) {
  const t = useTranslations("Home");
  const locale = useLocale();

  return (
    <section
      className="studio-shell py-[clamp(4rem,7vw,7.5rem)]"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div
        className="mb-[clamp(2rem,4vw,3.5rem)] flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-border pb-5"
        data-studio-reveal=""
      >
        <h2 id="tutorial-title" className="studio-h2">
          {t("catalogTitle")}
        </h2>
        <p
          className="py-[0.35rem] text-[0.85rem] text-muted-foreground"
          role="status"
        >
          {t("masterclassCount", { count: items.length })}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-x-[clamp(1.25rem,2.5vw,2.2rem)] gap-y-[clamp(2.75rem,5vw,4.5rem)] min-[581px]:grid-cols-2 min-[861px]:grid-cols-3">
        {items.map((tutorial) => {
          const isOnly = items.length === 1;
          return (
            <article
              className={cn(
                "studio-card group/card relative flex flex-col [--studio-press-scale:0.986] has-focus-visible:outline-2 has-focus-visible:outline-offset-5 has-focus-visible:outline-ring motion-safe:has-[.studio-card-link:active]:scale-[0.986] motion-safe:has-[.studio-card-link:active]:duration-90",
                isOnly &&
                  "col-span-full grid max-w-5xl grid-cols-1 gap-[clamp(1.25rem,3.5vw,3rem)] min-[581px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]",
              )}
              key={tutorial.slug}
              data-studio-reveal=""
            >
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
                  className={cn(
                    "aspect-4/5 rounded-[0.2rem]",
                    isOnly && "aspect-[1.15] max-[580px]:aspect-4/5",
                  )}
                  imageClassName="motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease) motion-safe:group-hover/card:scale-[1.035] motion-safe:group-focus-within/card:scale-[1.035]"
                  sizes="(max-width: 580px) 94vw, (max-width: 860px) 46vw, 390px"
                />
              </ViewTransition>
              <div
                className={cn(
                  "flex flex-1 flex-col items-start gap-[0.65rem] border-b border-border px-0 pt-5 pb-6",
                  isOnly && "justify-center border-b-0 pt-0 pb-0",
                )}
              >
                <p className="flex flex-wrap items-center gap-[0.38rem] text-[0.75rem] font-medium text-muted-foreground [&_svg]:size-[0.9rem]">
                  {t(difficultyLabelKeys[tutorial.level])}
                  <span aria-hidden="true">·</span>
                  <Clock3 aria-hidden="true" />{" "}
                  {formatDuration(tutorial.durationSec)}{" "}
                  <span aria-hidden="true">·</span>{" "}
                  {tutorial.hasPdf
                    ? t("lessonsPdf", { count: tutorial.lessonsCount })
                    : t("lessons", { count: tutorial.lessonsCount })}
                </p>
                <h3
                  className={cn(
                    "studio-h3",
                    isOnly && "text-[clamp(1.7rem,3vw,2.6rem)]",
                  )}
                >
                  {tutorial.title}
                </h3>
                <p className="text-[0.9rem] leading-[1.62] text-muted-foreground">
                  {tutorial.description}
                </p>
                <p className="mb-[0.45rem] text-[0.76rem] leading-[1.55] text-muted-foreground">
                  {tutorial.material}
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
                    className="studio-text-link studio-card-link touch-manipulation [--studio-press-scale:0.96] after:absolute after:inset-0 after:content-['']"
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
