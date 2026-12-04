"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  cn,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ToggleGroup,
  ToggleGroupItem,
} from "@acme/ui";
import {
  ArrowRight,
  ChevronDown,
  Clock3,
  ImageOff,
  Ruler,
  Scissors,
  X,
} from "lucide-react";
import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import { useState } from "react";

import { tutorials } from "./studio-tutorials";

const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];
const densities = [
  { factor: 3.5, label: "Light / Openwork" },
  { factor: 4.5, label: "Medium / Standard" },
  { factor: 6, label: "Dense / Heavy" },
];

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

const cmPerInch = 2.54;
const outputFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const fieldInputClasses =
  "min-h-12 w-full rounded-lg border-input bg-background px-3 text-[0.95rem] transition-[border-color,box-shadow] duration-150 focus:border-sage focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--sage)_18%,transparent)] focus:outline-none";

export function CordCalculator() {
  const [unit, setUnit] = useState("imperial");
  const [length, setLength] = useState("24");
  const [lengthCm, setLengthCm] = useState(24 * cmPerInch);
  const [cords, setCords] = useState("12");
  const [density, setDensity] = useState(4.5);

  const metric = unit === "metric";
  const lengthInOutputUnits = lengthCm / (metric ? 100 : cmPerInch * 12);
  const cut = lengthInOutputUnits * density * 2;
  const total = cut * Number(cords) * 1.1;
  const lengthValid = lengthCm > 0 && Number.isFinite(cut);
  const cordsValid = Number.isSafeInteger(Number(cords)) && Number(cords) > 0;
  const outputUnit = metric ? "m" : "ft";

  function changeUnit(nextUnit: string | undefined) {
    if (!nextUnit || nextUnit === unit) return;
    if (length !== "" && Number.isFinite(lengthCm)) {
      const converted = lengthCm / (nextUnit === "metric" ? 1 : cmPerInch);
      setLength(String(Number(converted.toPrecision(10))));
    }
    setUnit(nextUnit);
  }

  return (
    <section
      className="studio-shell pb-[clamp(3.75rem,7vw,7rem)]"
      id="calculator"
      aria-labelledby="calculator-title"
    >
      <div className="grid gap-8 rounded-[1.1rem] border bg-muted p-[clamp(1.35rem,4.5vw,3.75rem)] min-[761px]:grid-cols-[1.45fr_1fr] min-[761px]:gap-12">
        <div>
          <p className="studio-kicker">
            <Ruler aria-hidden="true" /> Studio tool
          </p>
          <h2 id="calculator-title" className="studio-h2 mt-2.5 mb-3">
            Free Macramé Cord Length Calculator
          </h2>
          <p className="leading-[1.75] text-muted-foreground">
            Estimate how much cord to cut before starting your project.
          </p>
          <ToggleGroup
            aria-label="Measurement system"
            value={[unit]}
            onValueChange={([value]) => changeUnit(value)}
            className="studio-units my-5 max-w-full flex-wrap gap-1 bg-[#e7dfd2] p-1"
          >
            <ToggleGroupItem value="imperial">
              Imperial (in / ft)
            </ToggleGroupItem>
            <ToggleGroupItem value="metric">Metric (cm / m)</ToggleGroupItem>
          </ToggleGroup>
          <FieldGroup className="grid grid-cols-1 gap-4 min-[641px]:grid-cols-2">
            <Field data-invalid={length !== "" && !lengthValid}>
              <FieldLabel htmlFor="project-length">
                Finished length ({metric ? "cm" : "in"})
              </FieldLabel>
              <Input
                id="project-length"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={length}
                aria-invalid={length !== "" && !lengthValid}
                className={fieldInputClasses}
                onChange={(event) => {
                  setLength(event.target.value);
                  setLengthCm(
                    Number(event.target.value) * (metric ? 1 : cmPerInch),
                  );
                }}
              />
            </Field>
            <Field data-invalid={cords !== "" && !cordsValid}>
              <FieldLabel htmlFor="cord-count">Number of cords</FieldLabel>
              <Input
                id="cord-count"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={cords}
                aria-invalid={cords !== "" && !cordsValid}
                className={fieldInputClasses}
                onChange={(event) => setCords(event.target.value)}
              />
            </Field>
            <Field className="col-span-full">
              <FieldLabel htmlFor="knot-density">Knot density</FieldLabel>
              <div className="relative">
                <select
                  id="knot-density"
                  value={density}
                  className={cn(
                    fieldInputClasses,
                    "cursor-pointer appearance-none pr-10",
                  )}
                  onChange={(event) => setDensity(Number(event.target.value))}
                >
                  {densities.map(({ label, factor }) => (
                    <option value={factor} key={factor}>
                      {label} ×{factor}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
            </Field>
          </FieldGroup>
        </div>
        <div className="content-center rounded-xl bg-pine p-[clamp(1.3rem,4vw,2.6rem)] text-[#faf8f5]">
          <Scissors aria-hidden="true" className="mb-4 size-6 text-[#d9e3ce]" />
          <dl
            aria-live="polite"
            aria-atomic="true"
            className="[&>div+div]:mt-4 [&>div+div]:border-t [&>div+div]:border-white/25 [&>div+div]:pt-4"
          >
            <div>
              <dt className="text-[0.87rem] font-semibold">
                Single Cord Cut Length
              </dt>
              <dd className="my-1.5 font-serif text-[clamp(2.5rem,4vw,3.65rem)] leading-none break-words">
                {lengthValid
                  ? `${outputFormatter.format(cut)} ${outputUnit}`
                  : "—"}
              </dd>
              <dd className="text-[0.78rem] leading-normal text-[#e0e5db]">
                Fold this length in half for a Lark’s Head knot.
              </dd>
            </div>
            <div>
              <dt className="text-[0.87rem] font-semibold">
                Total Cord Needed
              </dt>
              <dd className="my-1.5 font-serif text-[clamp(2.5rem,4vw,3.65rem)] leading-none break-words">
                {lengthValid && cordsValid && Number.isFinite(total)
                  ? `${outputFormatter.format(total)} ${outputUnit}`
                  : "—"}
              </dd>
              <dd className="text-[0.78rem] leading-normal text-[#e0e5db]">
                Includes a 10% buffer for the full project.
              </dd>
            </div>
          </dl>
        </div>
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
