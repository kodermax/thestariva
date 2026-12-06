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
        <article className="studio-lesson">
          <div className="studio-lesson-heading">
            <p className="studio-kicker">
              {levelLabels[tutorial.level]} · {t("masterclassPreview")}
            </p>
            <h1 className="studio-destination-title">{tutorial.title}</h1>
            <p className="studio-intro">{tutorial.description}</p>
          </div>
          <ViewTransition
            name={`studio-cover-${tutorial.slug}`}
            default="none"
            share={{ "studio-cover": "studio-cover-morph", default: "none" }}
          >
            <div
              className="studio-card-image studio-lesson-image"
              data-studio-reveal=""
            >
              <StudioImage
                src={tutorial.coverUrl ?? ""}
                alt={tutorial.title}
                sizes="(max-width: 767px) 100vw, 580px"
              />
            </div>
          </ViewTransition>
          <div className="studio-lesson-details">
            <ul
              className="studio-lesson-format"
              aria-label={t("formatLabel")}
              data-studio-reveal=""
            >
              <li>
                <Play aria-hidden="true" />{" "}
                {t("videoLessons", { count: tutorial.lessonsCount })}
              </li>
              <li>
                <Clock3 aria-hidden="true" />{" "}
                {formatDuration(tutorial.durationSec)}
              </li>
              {tutorial.hasPdf ? (
                <li>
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
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="studio-lesson-access" data-studio-reveal="">
              <p className="studio-price">
                {tutorial.priceCents === 0
                  ? tHome("priceFree")
                  : formatPrice(tutorial.priceCents, tutorial.currency, locale)}
              </p>
              <a
                className="studio-button studio-dark"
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
