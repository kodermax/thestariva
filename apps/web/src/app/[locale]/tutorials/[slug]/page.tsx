import { ArrowUpRight, Check, Clock3, FileText, Play } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense, ViewTransition } from "react";
import { CourseLoading } from "~/app/studio-loading";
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
import { StudioProductImage } from "../../../studio-home";

type TutorialProps = {
  params: Promise<{ locale: string; slug: string }>;
};

async function tutorialFromParams(params: TutorialProps["params"]) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  if (!/^[a-z0-9-]{1,128}$/.test(slug)) notFound();
  const raw = await getPublishedMasterclass(slug, locale as Locale);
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
      <Suspense fallback={<CourseLoading />}>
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
  const isFree = tutorial.priceCents === 0;
  const price = isFree
    ? tHome("priceFree")
    : formatPrice(tutorial.priceCents, tutorial.currency, locale);
  const freeAccessUrl = `${localizedPath(locale, "/dashboard")}?start=${encodeURIComponent(tutorial.slug)}`;
  const purchaseUrl = isFree
    ? freeAccessUrl
    : (tutorial.boostyUrl ??
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(tutorial.title)}`);
  const purchaseLabel = isFree
    ? t("startFree")
    : tutorial.boostyUrl
      ? t("buyOnBoosty")
      : t("askAbout");
  const readyBody = isFree
    ? t("readyBodyFree")
    : tutorial.boostyUrl
      ? t("readyBody")
      : t("readyBodyEmail");
  const externalCheckout = !isFree && Boolean(tutorial.boostyUrl);
  const purchaseReassurance = [
    t("lifetimeAccess"),
    tHome("trustMeasurements"),
    isFree
      ? t("noPaymentRequired")
      : externalCheckout
        ? tHome("trustCheckout")
        : null,
  ].filter((item): item is string => Boolean(item));
  const detailImage =
    tutorial.briefImageUrl && tutorial.briefImageUrl !== tutorial.coverUrl
      ? tutorial.briefImageUrl
      : null;
  const productFaq = [
    [
      isFree ? tHome("questionFreeAccess") : tHome("questionPayment"),
      isFree
        ? tutorial.hasPdf
          ? tHome("answerFreeAccess")
          : tHome("answerFreeAccessNoPdf")
        : tutorial.boostyUrl
          ? tHome("answerPayment")
          : tHome("answerPaymentEmail"),
    ],
    [tHome("questionMeasurements"), tHome("answerMeasurements")],
    [tHome("questionExpiry"), tHome("answerExpiry")],
  ] as const;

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
        <article>
          <div className="grid grid-cols-1 items-start gap-y-[2rem] min-[761px]:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)] min-[761px]:gap-x-[clamp(2.5rem,6vw,6rem)]">
            <ViewTransition
              name={`studio-cover-${tutorial.slug}`}
              default="none"
              share={{ "studio-cover": "studio-cover-morph", default: "none" }}
            >
              <div className="min-[761px]:sticky min-[761px]:top-24">
                <StudioProductImage
                  src={tutorial.coverUrl}
                  alt={tutorial.title}
                  className="mx-auto aspect-4/5 max-h-[70svh] rounded-3xl max-[760px]:max-h-[46svh]"
                  imageClassName="motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease)"
                  sizes="(max-width: 760px) 94vw, (max-width: 1360px) 42vw, 560px"
                  preload
                />
              </div>
            </ViewTransition>
            <div className="grid gap-[1.35rem] min-[761px]:pt-[0.35rem]">
              <div className="grid gap-[0.85rem]">
                <p className="studio-kicker">
                  {levelLabels[tutorial.level]} · {t("masterclassPreview")}
                </p>
                <h1 className="studio-destination-title">{tutorial.title}</h1>
                {tutorial.subtitle ? (
                  <p className="font-serif text-[clamp(1.15rem,1.8vw,1.45rem)] leading-[1.35] text-foreground/82">
                    {tutorial.subtitle}
                  </p>
                ) : null}
                <p className="studio-intro">{tutorial.description}</p>
              </div>
              <ul
                className="flex flex-wrap gap-x-5 gap-y-2 border-y border-border py-3 text-[0.82rem] font-medium text-muted-foreground [&_svg]:size-[0.95rem] [&_svg]:text-brass"
                aria-label={t("formatLabel")}
                data-studio-reveal=""
              >
                <li className="flex items-center gap-[0.42rem]">
                  <Play aria-hidden="true" />
                  {t("videoLessons", { count: tutorial.lessonsCount })}
                </li>
                <li className="flex items-center gap-[0.42rem]">
                  <Clock3 aria-hidden="true" />
                  {formatDuration(tutorial.durationSec, locale)}
                </li>
                {tutorial.hasPdf ? (
                  <li className="flex items-center gap-[0.42rem]">
                    <FileText aria-hidden="true" /> {t("pdfPattern")}
                  </li>
                ) : null}
              </ul>
              <div className="grid gap-4 rounded-3xl bg-clay p-[clamp(1.25rem,2.4vw,1.75rem)]">
                <div className="flex flex-wrap items-center justify-between gap-[0.8rem]">
                  <p className="font-serif text-[clamp(2rem,3vw,2.7rem)] leading-none font-[560] tracking-[-0.03em]">
                    {price}
                  </p>
                  <a
                    className="studio-button studio-dark max-sm:w-full"
                    href={purchaseUrl}
                    target={externalCheckout ? "_blank" : undefined}
                    rel={externalCheckout ? "noopener noreferrer" : undefined}
                  >
                    {purchaseLabel}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </div>
                <p className="text-[0.78rem] leading-[1.55] text-muted-foreground">
                  {purchaseReassurance.map((item, index) => (
                    <span key={item}>
                      {item}
                      {index < purchaseReassurance.length - 1 ? (
                        <span
                          aria-hidden="true"
                          className="mx-[0.42rem] text-brass"
                        >
                          ·
                        </span>
                      ) : null}
                    </span>
                  ))}
                </p>
              </div>
              <Link
                className="studio-text-link"
                href="/dashboard?redeem=1#redeem"
                transitionTypes={["studio-nav"]}
                data-studio-reveal=""
              >
                {t("alreadyHaveCode")} <ArrowUpRight aria-hidden="true" />
              </Link>
              <dl>
                {[
                  [t("cord"), tutorial.material],
                  [t("measurements"), t("measurementsValue")],
                  [t("access"), t("accessValue")],
                ].map(([term, value]) => (
                  <div
                    key={term}
                    className="grid grid-cols-[minmax(5.75rem,0.7fr)_minmax(0,1.3fr)] gap-2 border-b border-border py-3 text-sm"
                  >
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {tutorial.whatYouLearn.length > 0 || tutorial.materials.length > 0 ? (
            <section className="mt-[clamp(4rem,7vw,7rem)] grid gap-[clamp(2rem,5vw,5rem)] border-t border-border pt-[clamp(2.5rem,5vw,4.5rem)] min-[761px]:grid-cols-2">
              {tutorial.whatYouLearn.length > 0 ? (
                <div data-studio-reveal="">
                  <h2 className="studio-destination-subtitle mb-6">
                    {t("whatYouLearnTitle")}
                  </h2>
                  <ul className="grid gap-3">
                    {tutorial.whatYouLearn.map((item) => (
                      <li
                        key={item}
                        className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-[0.95rem] leading-[1.6] text-muted-foreground"
                      >
                        <Check
                          aria-hidden="true"
                          className="mt-[0.22rem] size-4 text-primary"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {tutorial.materials.length > 0 ? (
                <div data-studio-reveal="">
                  <h2 className="studio-destination-subtitle mb-6">
                    {t("materialsTitle")}
                  </h2>
                  <ul className="border-t border-border">
                    {tutorial.materials.map((item) => (
                      <li
                        key={item}
                        className="border-b border-border py-3 text-[0.93rem] leading-[1.55] text-muted-foreground"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                  {tutorial.hasPdf ? (
                    <p className="mt-4 flex items-center gap-2 text-[0.82rem] font-medium text-primary">
                      <FileText aria-hidden="true" className="size-4" />
                      {t("pdfIncluded")}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}

          {tutorial.lessons.length > 0 ? (
            <section className="mt-[clamp(4rem,7vw,7rem)] grid gap-[clamp(1.75rem,4vw,4rem)] border-t border-border pt-[clamp(2.5rem,5vw,4.5rem)] min-[761px]:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
              <div data-studio-reveal="">
                <h2 className="studio-destination-subtitle">
                  {t("lessonsTitle")}
                </h2>
                <p className="studio-intro mt-4 text-[0.95rem]">
                  {t("videoLessons", { count: tutorial.lessonsCount })} ·{" "}
                  {formatDuration(tutorial.durationSec, locale)}
                </p>
              </div>
              <ol className="border-t border-border">
                {tutorial.lessons.map((lesson, index) => (
                  <li
                    key={lesson.title}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4"
                    data-studio-reveal=""
                  >
                    <span className="grid size-10 place-items-center rounded-full bg-clay text-sm font-semibold tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-serif text-[1.28rem] leading-[1.2] font-[560] tracking-[-0.02em]">
                        {lesson.title}
                      </h3>
                      {lesson.description ? (
                        <p className="mt-1 text-[0.88rem] leading-[1.55] text-muted-foreground">
                          {lesson.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 text-[0.76rem] font-medium whitespace-nowrap text-muted-foreground">
                      {lesson.free ? <span>{t("freePreview")}</span> : null}
                      {lesson.durationSec ? (
                        <span className="flex items-center gap-1">
                          <Clock3 aria-hidden="true" className="size-3.5" />
                          {formatDuration(lesson.durationSec, locale)}
                        </span>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {tutorial.briefOutro || detailImage ? (
            <section className="mt-[clamp(4rem,7vw,7rem)] grid items-center gap-[clamp(2rem,5vw,5rem)] border-t border-border pt-[clamp(2.5rem,5vw,4.5rem)] min-[761px]:grid-cols-2">
              <div data-studio-reveal="">
                <h2 className="studio-destination-subtitle mb-5">
                  {t("studioNotesTitle")}
                </h2>
                <div className="grid max-w-[36rem] gap-4 leading-[1.75] text-muted-foreground">
                  {[tutorial.briefOutro]
                    .filter((text) => text.length > 0)
                    .flatMap((text) => text.split(/\n+/))
                    .map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>
              </div>
              {detailImage ? (
                <StudioProductImage
                  src={detailImage}
                  alt={tutorial.title}
                  className="aspect-4/5 rounded-3xl min-[761px]:w-[86%] min-[761px]:justify-self-center"
                  sizes="(max-width: 760px) 94vw, 480px"
                />
              ) : null}
            </section>
          ) : null}

          <section className="mt-[clamp(4rem,7vw,7rem)] grid gap-[clamp(1.75rem,4vw,4rem)] border-t border-border pt-[clamp(2.5rem,5vw,4.5rem)] min-[761px]:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
            <div data-studio-reveal="">
              <h2 className="studio-destination-subtitle">
                {tHome("faqTitle")}
              </h2>
            </div>
            <div className="border-t border-border">
              {productFaq.map(([question, answer]) => (
                <details
                  key={question}
                  className="group border-b border-border py-4"
                  data-studio-reveal=""
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-[560] [&::-webkit-details-marker]:hidden">
                    {question}
                    <span
                      aria-hidden="true"
                      className="font-serif text-[1.45rem] leading-none text-brass transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-[42rem] text-[0.9rem] leading-[1.65] text-muted-foreground">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <section className="mt-[clamp(4rem,7vw,7rem)] mb-[clamp(1rem,3vw,2rem)] grid gap-6 rounded-[2rem] bg-studio-night p-[clamp(1.5rem,4vw,3rem)] text-studio-cream [--ring:var(--studio-lime)] min-[761px]:grid-cols-[minmax(0,1fr)_auto] min-[761px]:items-center">
            <div>
              <h2 className="studio-destination-subtitle">{t("readyTitle")}</h2>
              <p className="mt-3 max-w-[38rem] leading-[1.7] text-[#c9c1b3]">
                {readyBody}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <p className="font-serif text-[2.25rem] leading-none font-[560]">
                {price}
              </p>
              <a
                className="studio-button bg-studio-lime text-studio-night hover:bg-clay-hover"
                href={purchaseUrl}
                target={externalCheckout ? "_blank" : undefined}
                rel={externalCheckout ? "noopener noreferrer" : undefined}
              >
                {purchaseLabel}
                <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </section>
        </article>
      </ViewTransition>
    </>
  );
}
