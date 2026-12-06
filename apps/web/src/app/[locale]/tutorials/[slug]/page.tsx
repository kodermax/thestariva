import { ArrowUpRight, Clock3, FileText, Play } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense, ViewTransition } from "react";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { Link } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import {
  formatDuration,
  formatPrice,
  localizeMasterclass,
} from "~/lib/masterclasses";
import { getPublishedMasterclass } from "~/lib/masterclasses.server";
import { SITE_URL, SUPPORT_EMAIL } from "~/lib/site";
import {
  breadcrumbNode,
  organizationNode,
  productNode,
  structuredData,
} from "~/lib/structured-data";
import { StudioDestination } from "../../../studio-destination";
import { StudioImage } from "../../../studio-home";

type TutorialProps = {
  params: Promise<{ locale: string; slug: string }>;
};

async function tutorialFromParams(params: TutorialProps["params"]) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  if (!/^[a-z0-9-]{1,128}$/.test(slug)) notFound();
  const raw = await getPublishedMasterclass(slug);
  if (!raw) notFound();
  return { locale, tutorial: localizeMasterclass(raw, locale as Locale) };
}

export async function generateMetadata({
  params,
}: TutorialProps): Promise<Metadata> {
  const { locale, tutorial } = await tutorialFromParams(params);
  const path = `/tutorials/${tutorial.slug}`;

  return {
    title: tutorial.title,
    description: tutorial.description,
    alternates: {
      canonical: localizedPath(locale, path),
      languages: languageAlternates(path),
    },
  };
}

export default function TutorialPage({ params }: TutorialProps) {
  return (
    <StudioDestination backToTutorials>
      <Suspense>
        <TutorialDetails params={params} />
      </Suspense>
    </StudioDestination>
  );
}

async function TutorialDetails({ params }: TutorialProps) {
  const { locale, tutorial } = await tutorialFromParams(params);
  const t = await getTranslations("Tutorial");
  const tHome = await getTranslations("Home");
  const path = `/tutorials/${tutorial.slug}`;
  const url = `${SITE_URL}${localizedPath(locale, path)}`;
  const levelLabels = {
    beginner: tHome("difficultyBeginner"),
    intermediate: tHome("difficultyIntermediate"),
    advanced: tHome("difficultyAdvanced"),
  } as const;

  return (
    <>
      <script type="application/ld+json">
        {structuredData([
          organizationNode(),
          productNode({
            name: tutorial.title,
            description: tutorial.description,
            image: tutorial.coverUrl ?? `${SITE_URL}/opengraph-image`,
            price: tutorial.priceCents / 100,
            currency: tutorial.currency,
            url,
          }),
          breadcrumbNode([
            {
              name: t("breadcrumbHome"),
              item: `${SITE_URL}${localizedPath(locale)}`,
            },
            {
              name: t("breadcrumbMasterclasses"),
              item: `${SITE_URL}${localizedPath(locale)}/#tutorials`,
            },
            { name: tutorial.title },
          ]),
        ])}
      </script>
      <ViewTransition enter="studio-lesson-arrive" default="none">
        <article className="grid grid-cols-1 items-start gap-y-[1.15rem] min-[761px]:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] min-[761px]:gap-x-[clamp(1.5rem,5vw,5rem)] min-[761px]:gap-y-[1.4rem]">
          <div className="grid gap-4 min-[761px]:col-start-2 min-[761px]:row-start-1">
            <p className="studio-kicker">
              {levelLabels[tutorial.level]} · {t("masterclassPreview")}
            </p>
            <h1 className="studio-destination-title font-[inherit] font-[560] text-[clamp(2.4rem,4.65vw,4.55rem)] tracking-[-0.065em] [text-wrap:initial]">
              {tutorial.title}
            </h1>
            <p className="studio-intro">{tutorial.description}</p>
          </div>
          <ViewTransition
            name={`studio-cover-${tutorial.slug}`}
            default="none"
            share={{ "studio-cover": "studio-cover-morph", default: "none" }}
          >
            <div
              className="relative isolate aspect-[1.12] overflow-hidden rounded-xl bg-muted min-[761px]:col-start-1 min-[761px]:row-span-2 min-[761px]:row-start-1 min-[761px]:aspect-[4/4.6]"
              data-studio-reveal=""
            >
              <StudioImage
                src={tutorial.coverUrl ?? ""}
                alt={tutorial.title}
                className="motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease)"
                sizes="(max-width: 767px) 100vw, 580px"
              />
            </div>
          </ViewTransition>
          <div className="grid gap-[1.1rem] min-[761px]:col-start-2 min-[761px]:row-start-2 min-[761px]:gap-[1.45rem]">
            <ul
              className="flex flex-wrap gap-[0.35rem] min-[761px]:gap-[0.45rem]"
              aria-label={t("formatLabel")}
              data-studio-reveal=""
            >
              <li className="flex items-center gap-[0.3rem] rounded-full border border-border px-[0.52rem] py-[0.45rem] text-[0.7rem] font-medium min-[761px]:gap-[0.45rem] min-[761px]:px-[0.7rem] min-[761px]:py-2 min-[761px]:text-[0.77rem] [&_svg]:size-[0.9rem] [&_svg]:text-primary">
                <Play aria-hidden="true" />{" "}
                {t("videoLessons", { count: tutorial.lessonsCount })}
              </li>
              <li className="flex items-center gap-[0.3rem] rounded-full border border-border px-[0.52rem] py-[0.45rem] text-[0.7rem] font-medium min-[761px]:gap-[0.45rem] min-[761px]:px-[0.7rem] min-[761px]:py-2 min-[761px]:text-[0.77rem] [&_svg]:size-[0.9rem] [&_svg]:text-primary">
                <Clock3 aria-hidden="true" />{" "}
                {formatDuration(tutorial.durationSec)}
              </li>
              {tutorial.hasPdf ? (
                <li className="flex items-center gap-[0.3rem] rounded-full border border-border px-[0.52rem] py-[0.45rem] text-[0.7rem] font-medium min-[761px]:gap-[0.45rem] min-[761px]:px-[0.7rem] min-[761px]:py-2 min-[761px]:text-[0.77rem] [&_svg]:size-[0.9rem] [&_svg]:text-primary">
                  <FileText aria-hidden="true" /> {t("pdfPattern")}
                </li>
              ) : null}
            </ul>
            <dl className="studio-lesson-facts" data-studio-reveal="">
              {[
                [t("cord"), tutorial.material],
                [t("measurements"), t("measurementsValue")],
                [t("access"), t("accessValue")],
              ].map(([term, value]) => (
                <div
                  key={term}
                  className="grid grid-cols-[minmax(5.75rem,0.7fr)_minmax(0,1.3fr)] gap-2 border-t border-border py-[0.7rem] text-[0.87rem]"
                >
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="font-[550]">{value}</dd>
                </div>
              ))}
            </dl>
            <div
              className="flex flex-wrap items-center justify-between gap-[0.55rem] rounded-[0.6rem] bg-studio-lime px-3 py-[clamp(0.85rem,2vw,1.35rem)] min-[581px]:gap-[0.95rem] min-[581px]:px-[clamp(0.85rem,2vw,1.35rem)]"
              data-studio-reveal=""
            >
              <p className="text-[clamp(1.7rem,3vw,2.5rem)] leading-none font-semibold tracking-[-0.035em]">
                {tutorial.priceCents === 0
                  ? tHome("priceFree")
                  : formatPrice(tutorial.priceCents, tutorial.currency, locale)}
              </p>
              <a
                className="studio-button studio-dark max-[580px]:px-3"
                href={
                  tutorial.boostyUrl ??
                  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(tutorial.title)}`
                }
                target={tutorial.boostyUrl ? "_blank" : undefined}
                rel={tutorial.boostyUrl ? "noopener noreferrer" : undefined}
              >
                {tutorial.boostyUrl ? t("buyOnBoosty") : t("askAbout")}{" "}
                <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
            <Link
              className="studio-text-link"
              href="/dashboard"
              transitionTypes={["studio-nav"]}
              data-studio-reveal=""
            >
              {t("alreadyHaveCode")} <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </article>
      </ViewTransition>
    </>
  );
}
