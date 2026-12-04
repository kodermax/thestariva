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
import Link from "next/link";
import { useDeferredValue, useState, ViewTransition } from "react";

import { tutorials } from "./studio-tutorials";

const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];

const questions = [
  [
    "How do I pay and receive access?",
    "Complete checkout on Boosty and open the purchased post to find your Studio Access Code. Visit Redeem Code for help activating your tutorial.",
  ],
  [
    "Are measurements provided in inches as well as centimeters?",
    "Yes. Every pattern includes both US imperial and metric measurements, from the finished dimensions to the cord list.",
  ],
  [
    "Do tutorials expire?",
    "Activated tutorials include lifetime access to their video lessons and PDF patterns.",
  ],
  [
    "What skill level do I need?",
    "Start with a Beginner masterclass if you’re new to macramé. The lessons build skills one knot at a time, and the knot glossary lets you revisit the basics as needed.",
  ],
];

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
  const [dismissed, setDismissed] = useState(false);
  if (!isRuVisitor || dismissed) return null;
  return (
    <aside
      className="flex items-center justify-center gap-3 bg-muted px-4 py-1.5 text-[0.82rem]"
      aria-label="Regional store"
    >
      <p>
        Looking for Russian-language tutorials and local card payments?{" "}
        <a
          href="https://stariva.ru"
          className="underline underline-offset-[0.2em]"
        >
          Visit our Russian store at stariva.ru →
        </a>
      </p>
      <button
        type="button"
        aria-label="Dismiss regional notice"
        className="cursor-pointer p-1.5"
        onClick={() => setDismissed(true)}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  );
}

const [botanical, lantern, tapestry] = tutorials;
const featuredTutorials = [tapestry, lantern, botanical];

export function FeaturedProjects() {
  const [index, setIndex] = useState(0);
  const tutorial = featuredTutorials[index] ?? tapestry;
  const count = featuredTutorials.length;

  function showProject(offset: number) {
    setIndex((current) => (current + offset + count) % count);
  }

  return (
    <figure className="studio-hero-figure" aria-label="Featured masterclasses">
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
            Featured masterclass · {index + 1} / {count}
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
            aria-label="Previous featured masterclass"
            onClick={() => showProject(-1)}
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next featured masterclass"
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
  const [difficulty, setDifficulty] = useState("All");
  const displayedDifficulty = useDeferredValue(difficulty);
  const visibleTutorials = tutorials.filter(
    ({ level }) =>
      displayedDifficulty === "All" || level === displayedDifficulty,
  );

  return (
    <section
      className="studio-shell studio-catalog"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div className="studio-catalog-heading" data-studio-reveal="">
        <h2 id="tutorial-title" className="studio-h2">
          The masterclasses
        </h2>
        <ToggleGroup
          aria-label="Filter tutorials by difficulty"
          value={[difficulty]}
          onValueChange={([value]) => value && setDifficulty(value)}
          spacing={0}
          className="studio-filters flex-wrap"
        >
          {difficulties.map((level) => (
            <ToggleGroupItem key={level} value={level}>
              {level}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p className="studio-catalog-count" role="status">
        {visibleTutorials.length}{" "}
        {visibleTutorials.length === 1 ? "masterclass" : "masterclasses"}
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
                      displayedDifficulty === "All"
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
                  <span aria-hidden="true">·</span> {tutorial.lessons} lessons +
                  PDF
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
                    aria-label={`View tutorial: ${tutorial.title}`}
                  >
                    View class{" "}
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
  return (
    <section
      className="studio-shell grid gap-6 border-t py-[clamp(3.75rem,7vw,7rem)] min-[761px]:grid-cols-[0.82fr_1.18fr] min-[761px]:gap-16"
      aria-labelledby="faq-title"
    >
      <div data-studio-reveal="">
        <h2 id="faq-title" className="studio-h2 mb-4">
          Common questions
        </h2>
        <p className="max-w-88 text-[0.94rem] leading-[1.7] text-muted-foreground">
          Everything about access, measurements and formats. Still unsure?{" "}
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            Write to us <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <Accordion className="studio-accordion border-t">
        {questions.map(([question, answer]) => (
          <AccordionItem key={question} value={question} data-studio-reveal="">
            <AccordionTrigger>{question}</AccordionTrigger>
            <AccordionContent>{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
