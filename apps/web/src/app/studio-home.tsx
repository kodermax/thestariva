"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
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
  "relative isolate aspect-[1.43] overflow-hidden rounded-t-[0.55rem] bg-[#c8b194] max-[760px]:aspect-[1.2]";
const featuredActionButtonClass =
  "grid size-[2.75rem] cursor-pointer [--studio-press-scale:0.96] touch-manipulation place-items-center rounded-full border border-[#8e9b64] hover:bg-studio-night hover:text-studio-lime active:bg-[#343e2c] active:text-studio-cream motion-safe:transition-[scale,background-color,color,border-color] motion-safe:duration-200 motion-safe:ease-(--studio-ease) motion-safe:active:scale-[0.96] motion-safe:active:duration-75 [&_svg]:size-4";

export function StudioImage({ alt, src, className, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"]>();
  if (!src || failedSource === src) {
    return (
      <span
        className="absolute inset-0 grid place-items-center bg-muted text-sage"
        role="img"
        aria-label={alt}
      >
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
  // Featured masterclasses first, then fill up to three with the rest.
  const featuredTutorials = [...items]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);
  const [index, setIndex] = useState(0);
  const count = featuredTutorials.length;
  const tutorial = featuredTutorials[index] ?? featuredTutorials[0];

  if (!tutorial) {
    return (
      <div className={heroImageClass}>
        <StudioImage
          src="/images/hero-macrame.jpg"
          alt=""
          className="motion-safe:animate-[studio-featured-in_550ms_var(--studio-ease)_both]"
          sizes="(max-width: 760px) 94vw, 55vw"
          preload
        />
      </div>
    );
  }

  function showProject(offset: number) {
    setIndex((current) => (current + offset + count) % count);
  }

  return (
    <figure
      className="min-w-0 motion-safe:animate-[studio-rise_850ms_var(--studio-ease)_backwards] motion-safe:[animation-delay:120ms]"
      aria-label={t("featuredGroup")}
    >
      <div className={heroImageClass}>
        {tutorial.coverUrl && (
          <Image
            key={`backdrop-${tutorial.slug}`}
            src={tutorial.coverUrl}
            alt=""
            fill
            aria-hidden="true"
            className="scale-[1.2] object-cover blur-[1.4rem] saturate-[1.05] brightness-[0.98]"
            sizes="(max-width: 760px) 94vw, (max-width: 1360px) 55vw, 710px"
          />
        )}
        <StudioImage
          key={tutorial.slug}
          src={tutorial.coverUrl ?? ""}
          alt={tutorial.title}
          className="object-contain motion-safe:animate-[studio-featured-in_550ms_var(--studio-ease)_both]"
          sizes="(max-width: 760px) 94vw, (max-width: 1360px) 55vw, 710px"
          preload={index === 0}
        />
      </div>
      <figcaption className="flex min-h-21 items-center justify-between gap-3 rounded-b-[0.55rem] bg-studio-lime px-[clamp(0.75rem,2.5vw,1.35rem)] py-[0.85rem] max-[760px]:min-h-[4.65rem]">
        <div className="grid gap-[0.3rem]" aria-live="polite">
          <span className="text-[0.67rem] font-[650] uppercase tracking-[0.075em] text-[#414a2c]">
            {t("featuredLabel", { index: index + 1, count })}
          </span>
          <Link
            className="inline-flex w-fit items-baseline gap-[0.45rem] text-[clamp(0.9rem,1.65vw,1.25rem)] leading-[1.2] font-semibold tracking-[-0.035em] hover:underline hover:underline-offset-[0.2em] [&_svg]:size-[0.9em] [&_svg]:flex-none"
            href={`/tutorials/${tutorial.slug}`}
            transitionTypes={["studio-nav"]}
          >
            {tutorial.title} <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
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
      </figcaption>
    </figure>
  );
}

export function TutorialGrid({ items }: { items: CatalogMasterclass[] }) {
  const t = useTranslations("Home");
  const locale = useLocale();

  return (
    <section
      className="studio-shell py-[clamp(3.5rem,6vw,6rem)]"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div
        className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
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
      <div className="grid grid-cols-1 gap-[clamp(1.25rem,2.5vw,2.2rem)] min-[581px]:grid-cols-2 min-[861px]:grid-cols-3">
        {items.map((tutorial) => {
          const isOnly = items.length === 1;
          return (
            <article
              className={cn(
                "studio-card group/card relative flex flex-col [--studio-press-scale:0.986] border-b border-border has-focus-visible:outline-2 has-focus-visible:outline-offset-5 has-focus-visible:outline-ring motion-safe:transition-[scale,box-shadow] motion-safe:duration-230 motion-safe:ease-(--studio-ease) motion-safe:hover:shadow-[0_0.8rem_1.65rem_rgb(30_34_27/9%)] motion-safe:has-[.studio-card-link:active]:scale-[0.986] motion-safe:has-[.studio-card-link:active]:duration-90",
                isOnly &&
                  "col-span-full grid max-w-5xl grid-cols-1 min-[581px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]",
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
                <div
                  className={cn(
                    "relative isolate aspect-[1/1.05] overflow-hidden rounded-xl bg-muted",
                    isOnly &&
                      "aspect-[1.25] rounded-[0.65rem_0_0_0.65rem] max-[580px]:aspect-[1/1.05] max-[580px]:rounded-xl",
                  )}
                >
                  <StudioImage
                    src={tutorial.coverUrl ?? ""}
                    alt={tutorial.title}
                    className="object-contain motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease) motion-safe:group-hover/card:scale-[1.045] motion-safe:group-focus-within/card:scale-[1.045]"
                    sizes="(max-width: 580px) 94vw, (max-width: 860px) 46vw, 390px"
                  />
                  <Badge className="absolute top-[0.9rem] left-[0.9rem] min-h-[1.6rem] bg-[#53614c] px-[0.65rem] text-white">
                    {t(difficultyLabelKeys[tutorial.level])}
                  </Badge>
                </div>
              </ViewTransition>
              <div
                className={cn(
                  "flex flex-1 flex-col items-start gap-[0.65rem] px-0 pt-5 pb-6",
                  isOnly && "p-[clamp(1.25rem,3.5vw,3rem)]",
                )}
              >
                <p className="flex flex-wrap items-center gap-[0.38rem] text-[0.75rem] font-medium text-muted-foreground [&_svg]:size-[0.9rem]">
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
                    isOnly && "text-[clamp(1.4rem,3vw,2.45rem)]",
                  )}
                >
                  {tutorial.title}
                </h3>
                <p className="text-[0.86rem] leading-[1.55] text-muted-foreground">
                  {tutorial.description}
                </p>
                <p className="mb-[0.45rem] text-[0.72rem] leading-[1.55] text-muted-foreground">
                  {tutorial.material}
                </p>
                <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-[0.65rem] border-t border-border pt-[0.8rem]">
                  <p className="text-[1.35rem] leading-none font-semibold tracking-[-0.035em]">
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
                    <span className="grid size-[2.3rem] place-items-center rounded-full bg-muted transition-colors duration-200 group-hover/card:bg-studio-lime group-focus-within/card:bg-studio-lime group-has-[.studio-card-link:active]/card:bg-studio-lime">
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
