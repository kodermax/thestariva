"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ToggleGroup,
  ToggleGroupItem,
} from "@acme/ui";
import { ArrowRight, Clock3, ImageOff, Ruler, Scissors, X } from "lucide-react";
import Image, { type ImageProps } from "next/image";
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

export function StudioImage({ alt, src, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"]>();
  if (failedSource === src) {
    return (
      <span className="studio-image-fallback" role="img" aria-label={alt}>
        <ImageOff aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      fill
      onError={() => setFailedSource(src)}
    />
  );
}

export function RegionalNotice({ isRuVisitor }: { isRuVisitor: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  if (!isRuVisitor || dismissed) return null;
  return (
    <aside className="studio-notice" aria-label="Regional store">
      <p>
        Looking for Russian-language tutorials and local card payments?{" "}
        <a href="https://stariva.ru">Visit our Russian store at stariva.ru →</a>
      </p>
      <button
        type="button"
        aria-label="Dismiss regional notice"
        onClick={() => setDismissed(true)}
      >
        <X aria-hidden="true" />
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
      className="studio-shell studio-section studio-tutorials"
      id="tutorials"
      aria-labelledby="tutorial-title"
    >
      <div className="studio-section-heading">
        <h2 id="tutorial-title">Popular Video Masterclasses</h2>
        <ToggleGroup
          aria-label="Filter tutorials by difficulty"
          value={[difficulty]}
          onValueChange={([value]) => value && setDifficulty(value)}
          spacing={2}
          className="studio-filters"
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
      <div className="studio-grid">
        {visibleTutorials.map((tutorial) => (
          <article className="studio-card" key={tutorial.slug}>
            <div className="studio-cover">
              <StudioImage
                src={`/images/${tutorial.slug}.webp`}
                alt={tutorial.alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px"
              />
              <Badge className="studio-level" data-level={tutorial.level}>
                {tutorial.level}
              </Badge>
            </div>
            <div className="studio-card-body">
              <div className="studio-meta">
                <Clock3 aria-hidden="true" /> {tutorial.duration}{" "}
                <span aria-hidden="true">·</span> {tutorial.lessons} Lessons +
                PDF
              </div>
              <h3>{tutorial.title}</h3>
              <p>{tutorial.description}</p>
              <Badge variant="secondary" className="studio-material">
                {tutorial.material}
              </Badge>
              <div className="studio-card-footer">
                <strong>
                  ${tutorial.price} <small>USD</small>
                </strong>
                <a
                  className="studio-text-link"
                  href={`/tutorials/${tutorial.slug}`}
                  aria-label={`View tutorial: ${tutorial.title}`}
                >
                  View Tutorial <ArrowRight aria-hidden="true" />
                </a>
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
      className="studio-shell studio-section"
      id="calculator"
      aria-labelledby="calculator-title"
    >
      <div className="studio-calculator">
        <div className="studio-calc-form">
          <p className="studio-kicker">
            <Ruler aria-hidden="true" /> Studio tool
          </p>
          <h2 id="calculator-title">Free Macramé Cord Length Calculator</h2>
          <p>Estimate how much cord to cut before starting your project.</p>
          <ToggleGroup
            aria-label="Measurement system"
            value={[unit]}
            onValueChange={([value]) => changeUnit(value)}
            className="studio-units"
          >
            <ToggleGroupItem value="imperial">
              Imperial (in / ft)
            </ToggleGroupItem>
            <ToggleGroupItem value="metric">Metric (cm / m)</ToggleGroupItem>
          </ToggleGroup>
          <FieldGroup className="studio-fields">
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
                onChange={(event) => setCords(event.target.value)}
              />
            </Field>
            <Field className="studio-density">
              <FieldLabel htmlFor="knot-density">Knot density</FieldLabel>
              <select
                id="knot-density"
                value={density}
                onChange={(event) => setDensity(Number(event.target.value))}
              >
                {densities.map(({ label, factor }) => (
                  <option value={factor} key={factor}>
                    {label} ×{factor}
                  </option>
                ))}
              </select>
            </Field>
          </FieldGroup>
        </div>
        <div className="studio-calc-output">
          <Scissors aria-hidden="true" />
          <dl aria-live="polite" aria-atomic="true">
            <div>
              <dt>Single Cord Cut Length</dt>
              <dd>
                {lengthValid
                  ? `${outputFormatter.format(cut)} ${outputUnit}`
                  : "—"}
              </dd>
              <dd className="studio-output-note">
                Fold this length in half for a Lark’s Head knot.
              </dd>
            </div>
            <div>
              <dt>Total Cord Needed</dt>
              <dd>
                {lengthValid && cordsValid && Number.isFinite(total)
                  ? `${outputFormatter.format(total)} ${outputUnit}`
                  : "—"}
              </dd>
              <dd className="studio-output-note">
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
      className="studio-shell studio-section studio-faq"
      aria-labelledby="faq-title"
    >
      <h2 id="faq-title">Frequently Asked Questions</h2>
      <Accordion className="studio-accordion">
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
