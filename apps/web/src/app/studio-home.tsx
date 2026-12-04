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
import { ArrowRight, Clock3, ImageOff, X } from "lucide-react";
import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import { useState } from "react";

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

export function TutorialGrid() {
  const [difficulty, setDifficulty] = useState("All");
  const visibleTutorials = tutorials.filter(
    ({ level }) => difficulty === "All" || level === difficulty,
  );

  return (
    <section
      className="studio-shell border-t pt-[clamp(2rem,4.5vw,4.5rem)] pb-[clamp(3.75rem,7vw,7rem)]"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 max-sm:flex-col max-sm:items-start">
        <h2 id="tutorial-title" className="studio-h2">
          Popular Video Masterclasses
        </h2>
        <ToggleGroup
          aria-label="Filter tutorials by difficulty"
          value={[difficulty]}
          onValueChange={([value]) => value && setDifficulty(value)}
          spacing={2}
          className="studio-filters flex-wrap max-sm:w-full max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:pb-1.5 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
        >
          {difficulties.map((level) => (
            <ToggleGroupItem key={level} value={level}>
              {level}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p className="sr-only" role="status">
        {visibleTutorials.length}{" "}
        {visibleTutorials.length === 1 ? "tutorial" : "tutorials"} shown
      </p>
      <div className="grid grid-cols-1 gap-6 min-[641px]:grid-cols-2 min-[1000px]:grid-cols-3 min-[1000px]:gap-8">
        {visibleTutorials.map((tutorial) => (
          <article
            className="group flex flex-col overflow-hidden rounded-2xl border bg-[#fffcf8]"
            key={tutorial.slug}
          >
            <div className="relative isolate aspect-[4/5] overflow-hidden bg-muted">
              <StudioImage
                src={`/images/${tutorial.slug}.webp`}
                alt={tutorial.alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px"
                className="transition-transform duration-[450ms] group-hover:scale-[1.035]"
              />
              <Badge className="studio-level" data-level={tutorial.level}>
                {tutorial.level}
              </Badge>
            </div>
            <div className="flex flex-1 flex-col items-start gap-2.5 p-5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
                <Clock3 aria-hidden="true" /> {tutorial.duration}{" "}
                <span aria-hidden="true">·</span> {tutorial.lessons} Lessons +
                PDF
              </div>
              <h3 className="studio-h3">{tutorial.title}</h3>
              <p className="text-[0.83rem] leading-relaxed text-muted-foreground">
                {tutorial.description}
              </p>
              <Badge variant="secondary" className="mb-1">
                {tutorial.material}
              </Badge>
              <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-2 border-t pt-3.5">
                <strong className="text-lg">
                  ${tutorial.price}{" "}
                  <small className="text-[0.65rem] font-normal text-muted-foreground">
                    USD
                  </small>
                </strong>
                <Link
                  className="studio-text-link"
                  href={`/tutorials/${tutorial.slug}`}
                  aria-label={`View tutorial: ${tutorial.title}`}
                >
                  View Tutorial <ArrowRight aria-hidden="true" />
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
  return (
    <section
      className="studio-shell grid gap-6 border-t py-[clamp(3.75rem,7vw,7rem)] min-[761px]:grid-cols-[0.82fr_1.18fr] min-[761px]:gap-16"
      aria-labelledby="faq-title"
    >
      <div>
        <h2 id="faq-title" className="studio-h2 mb-4">
          Frequently Asked Questions
        </h2>
        <p className="max-w-[22rem] text-[0.94rem] leading-[1.7] text-muted-foreground">
          Everything about access, measurements and formats. Still unsure?{" "}
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            Write to us <ArrowRight aria-hidden="true" />
          </a>
        </p>
      </div>
      <Accordion className="studio-accordion border-t">
        {questions.map(([question, answer]) => (
          <AccordionItem key={question} value={question}>
            <AccordionTrigger>{question}</AccordionTrigger>
            <AccordionContent>{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
