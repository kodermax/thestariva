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
      <div className="studio-hero-image">
        <StudioImage
          src="/images/hero-macrame.jpg"
          alt=""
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
    <figure className="studio-hero-figure" aria-label={t("featuredGroup")}>
      <div className="studio-hero-image">
        {tutorial.coverUrl && (
          <Image
            key={`backdrop-${tutorial.slug}`}
            src={tutorial.coverUrl}
            alt=""
            fill
            aria-hidden="true"
            className="studio-hero-backdrop"
            sizes="(max-width: 760px) 94vw, (max-width: 1360px) 55vw, 710px"
          />
        )}
        <StudioImage
          key={tutorial.slug}
          src={tutorial.coverUrl ?? ""}
          alt={tutorial.title}
          className="object-contain"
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
        {count > 1 && (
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
      className="studio-shell studio-catalog"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div className="studio-catalog-heading" data-studio-reveal="">
        <h2 id="tutorial-title" className="studio-h2">
          {t("catalogTitle")}
        </h2>
        <p className="studio-catalog-count" role="status">
          {t("masterclassCount", { count: items.length })}
        </p>
      </div>
      <div className="studio-card-grid">
        {items.map((tutorial) => (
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
                  src={tutorial.coverUrl ?? ""}
                  alt={tutorial.title}
                  className="object-contain"
                  sizes="(max-width: 580px) 94vw, (max-width: 860px) 46vw, 390px"
                />
                <Badge className="studio-level">
                  {t(difficultyLabelKeys[tutorial.level])}
                </Badge>
              </div>
            </ViewTransition>
            <div className="studio-card-copy">
              <p className="studio-card-meta">
                <Clock3 aria-hidden="true" />{" "}
                {formatDuration(tutorial.durationSec)}{" "}
                <span aria-hidden="true">·</span>{" "}
                {tutorial.hasPdf
                  ? t("lessonsPdf", { count: tutorial.lessonsCount })
                  : t("lessons", { count: tutorial.lessonsCount })}
              </p>
              <h3 className="studio-h3">{tutorial.title}</h3>
              <p className="studio-card-blurb">{tutorial.description}</p>
              <p className="studio-card-material">{tutorial.material}</p>
              <div className="studio-card-bottom">
                <p className="studio-price">
                  {tutorial.priceCents === 0
                    ? t("priceFree")
                    : formatPrice(
                        tutorial.priceCents,
                        tutorial.currency,
                        locale,
                      )}
                </p>
                <Link
                  className="studio-text-link studio-card-link"
                  href={`/tutorials/${tutorial.slug}`}
                  transitionTypes={["studio-nav", "studio-cover"]}
                  aria-label={t("viewClassWithTitle", {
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
