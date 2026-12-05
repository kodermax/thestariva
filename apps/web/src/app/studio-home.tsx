"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  cn,
  ToggleGroup,
  ToggleGroupItem,
} from "@acme/ui";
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
import { useDeferredValue, useState, ViewTransition } from "react";
import { Link } from "~/i18n/navigation";
import type { Locale } from "~/i18n/routing";

import { getTutorials, type TutorialSlug } from "./studio-tutorials";

const difficultyKeys = ["all", "beginner", "intermediate", "advanced"] as const;

type DifficultyKey = (typeof difficultyKeys)[number];

const difficultyLabelKeys = {
  all: "difficultyAll",
  beginner: "difficultyBeginner",
  intermediate: "difficultyIntermediate",
  advanced: "difficultyAdvanced",
} as const;

export function StudioImage({ alt, src, className, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"]>();
  if (failedSource === src) {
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

const featuredSlugs: TutorialSlug[] = [
  "sculptural-leaf-tapestry",
  "woven-lantern-cover",
  "botanical-wall-hanging",
];

export function FeaturedProjects() {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  const tutorials = getTutorials(locale);
  const featuredTutorials = featuredSlugs
    .map((slug) => tutorials.find((tutorial) => tutorial.slug === slug))
    .filter((tutorial) => tutorial !== undefined);
  const [index, setIndex] = useState(0);
  const count = featuredTutorials.length;
  const tutorial = featuredTutorials[index] ?? featuredTutorials[0];

  if (!tutorial) return null;

  function showProject(offset: number) {
    setIndex((current) => (current + offset + count) % count);
  }

  return (
    <figure className="studio-hero-figure" aria-label={t("featuredGroup")}>
      <div className="studio-hero-image">
        <StudioImage
          key={tutorial.slug}
          src={`/images/${tutorial.slug}.webp`}
          alt={tutorial.alt}
          sizes="(max-width: 760px) 94vw, (max-width: 1360px) 55vw, 710px"
          preload={index === 0}
        />
      </div>
      <figcaption className="studio-hero-caption">
        <div className="studio-featured-info" aria-live="polite">
          <span className="studio-featured-label">
            {t("featuredLabel", { index: index + 1, count })}
          </span>
          <Link
            className="studio-featured-link"
            href={`/tutorials/${tutorial.slug}`}
            transitionTypes={["studio-nav"]}
          >
            {tutorial.title} <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div className="studio-featured-actions">
          <button
            type="button"
            aria-label={t("previousFeatured")}
            onClick={() => showProject(-1)}
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t("nextFeatured")}
            onClick={() => showProject(1)}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

export function TutorialGrid() {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  const tutorials = getTutorials(locale);
  const [difficulty, setDifficulty] = useState<DifficultyKey>("all");
  const displayedDifficulty = useDeferredValue(difficulty);
  const visibleTutorials = tutorials.filter(
    ({ difficulty: tutorialDifficulty }) =>
      displayedDifficulty === "all" ||
      tutorialDifficulty === displayedDifficulty,
  );

  return (
    <section
      className="studio-shell studio-catalog"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div className="studio-catalog-heading" data-studio-reveal="">
        <h2 id="tutorial-title" className="studio-h2">
          {t("catalogTitle")}
        </h2>
        <ToggleGroup
          aria-label={t("filterLabel")}
          value={[difficulty]}
          onValueChange={([value]) =>
            value && setDifficulty(value as DifficultyKey)
          }
          spacing={0}
          className="studio-filters flex-wrap"
        >
          {difficultyKeys.map((level) => (
            <ToggleGroupItem key={level} value={level}>
              {t(difficultyLabelKeys[level])}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p className="studio-catalog-count" role="status">
        {t("masterclassCount", { count: visibleTutorials.length })}
      </p>
      <ViewTransition
        key={displayedDifficulty}
        name="studio-catalog-results"
        share="studio-filter-swap"
        default="none"
      >
        <div className="studio-card-grid">
          {visibleTutorials.map((tutorial) => (
            <article
              className="studio-card"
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
                <div className="studio-card-image">
                  <StudioImage
                    src={`/images/${tutorial.slug}.webp`}
                    alt={tutorial.alt}
                    sizes={
                      displayedDifficulty === "all"
                        ? "(max-width: 580px) 94vw, (max-width: 860px) 46vw, 390px"
                        : "(max-width: 580px) 94vw, (max-width: 1200px) 45vw, 510px"
                    }
                  />
                  <Badge className="studio-level">{tutorial.level}</Badge>
                </div>
              </ViewTransition>
              <div className="studio-card-copy">
                <p className="studio-card-meta">
                  <Clock3 aria-hidden="true" /> {tutorial.duration}{" "}
                  <span aria-hidden="true">·</span>{" "}
                  {t("lessonsPdf", { count: tutorial.lessons })}
                </p>
                <h3 className="studio-h3">{tutorial.title}</h3>
                <p className="studio-card-blurb">{tutorial.description}</p>
                <p className="studio-card-material">{tutorial.material}</p>
                <div className="studio-card-bottom">
                  <p className="studio-price">
                    ${tutorial.price} <small>USD</small>
                  </p>
                  <Link
                    className="studio-text-link studio-card-link"
                    href={`/tutorials/${tutorial.slug}`}
                    transitionTypes={["studio-nav", "studio-cover"]}
                    aria-label={t("viewTutorialAria", {
                      title: tutorial.title,
                    })}
                  >
                    {t("viewClass")}{" "}
                    <span>
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </ViewTransition>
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
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            {t("writeToUs")} <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <Accordion className="studio-accordion border-t">
        {questions.map(({ question, answer }) => (
          <AccordionItem key={question} value={question} data-studio-reveal="">
            <AccordionTrigger>{question}</AccordionTrigger>
            <AccordionContent>{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
