import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CreditCard,
  Mail,
  Ruler,
  Ticket,
} from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { Link } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { localizeCatalog } from "~/lib/masterclasses";
import { getPublishedMasterclasses } from "~/lib/masterclasses.server";
import { SITE_NAME } from "~/lib/site";
import {
  organizationNode,
  structuredData,
  websiteNode,
} from "~/lib/structured-data";
import { StudioHeader, Wordmark } from "../studio-header";
import {
  FeaturedProjects,
  RegionalNotice,
  StudioFaq,
  StudioImage,
  TutorialGrid,
} from "../studio-home";
import { StudioPageTransition } from "../studio-page-transition";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const canonical = localizedPath(locale);

  return {
    // `title.template` from the layout does not apply to the same segment, so
    // the brand suffix is added here explicitly.
    title: { absolute: `${t("title")} | ${SITE_NAME}` },
    description: t("description"),
    alternates: {
      canonical,
      languages: languageAlternates(),
    },
    // The image itself comes from [locale]/opengraph-image.tsx.
    openGraph: {
      title: t("title"),
      description: t("description"),
      type: "website",
      siteName: SITE_NAME,
      url: canonical,
    },
  };
}

async function VisitorNotice() {
  const request = await headers();
  const country =
    request.get("x-vercel-ip-country") ?? request.get("cf-ipcountry");
  return <RegionalNotice isRuVisitor={country?.toUpperCase() === "RU"} />;
}

export default async function Page({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations("Home");
  const steps = [
    {
      icon: BookOpen,
      title: t("stepChooseTitle"),
      description: t("stepChooseDescription"),
    },
    {
      icon: CreditCard,
      title: t("stepCheckoutTitle"),
      description: t("stepCheckoutDescription"),
    },
    {
      icon: Ticket,
      title: t("stepAccessTitle"),
      description: t("stepAccessDescription"),
    },
  ];
  const trustItems = [
    { icon: BookOpen, label: t("trustLifetime") },
    { icon: Ruler, label: t("trustMeasurements") },
    { icon: CreditCard, label: t("trustCheckout") },
  ];
  const footerLinks = [
    [t("footerTutorials"), "#tutorials"],
    [t("footerTerms"), "/terms"],
    [t("footerPrivacy"), "/privacy"],
  ] as const;

  const catalog = localizeCatalog(
    await getPublishedMasterclasses(),
    locale as Locale,
  );

  return (
    <div className="studio studio-home">
      <script type="application/ld+json">
        {structuredData([organizationNode(), websiteNode(locale)])}
      </script>
      <a
        className="fixed top-2 left-2 z-20 translate-y-[-150%] bg-background px-4 py-3 focus:translate-y-0"
        href="#main"
      >
        {t("skipToContent")}
      </a>
      <Suspense fallback={null}>
        <VisitorNotice />
      </Suspense>
      <StudioHeader />
      <StudioPageTransition>
        <main id="main">
          <section className="studio-hero" aria-labelledby="hero-title">
            <div className="studio-shell studio-hero-grid">
              <div className="studio-hero-copy">
                <p className="studio-kicker">{t("kicker")}</p>
                <h1 id="hero-title" className="studio-h1">
                  {t("heroTitleStart")} <span>{t("heroTitleAccent")}</span>
                </h1>
                <p className="studio-intro">{t("intro")}</p>
                <div className="studio-hero-actions">
                  <a className="studio-button studio-primary" href="#tutorials">
                    {t("exploreMasterclasses")} <ArrowDown aria-hidden="true" />
                  </a>
                  <a className="studio-text-link" href="#how-it-works">
                    {t("howItWorks")} <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </div>
              <FeaturedProjects items={catalog} />
            </div>
            <ul className="studio-shell studio-benefits">
              {trustItems.map(({ icon: Icon, label }) => (
                <li key={label} data-studio-reveal="">
                  <Icon aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </section>
          <TutorialGrid items={catalog} />
          <section
            className="studio-process"
            id="how-it-works"
            aria-labelledby="process-title"
          >
            <div className="studio-shell studio-process-layout">
              <div className="studio-process-heading" data-studio-reveal="">
                <h2 id="process-title" className="studio-h2">
                  {t("processTitle")}
                </h2>
                <Link
                  className="studio-button studio-outline"
                  href="/dashboard"
                  transitionTypes={["studio-nav"]}
                >
                  {t("redeemAccess")} <ArrowRight aria-hidden="true" />
                </Link>
              </div>
              <ol>
                {steps.map(({ icon: Icon, title, description }, index) => (
                  <li key={title} className="studio-step" data-studio-reveal="">
                    <span className="studio-step-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="studio-h3">{title}</h3>
                      <p className="studio-step-description">{description}</p>
                    </div>
                    <div className="studio-step-icon">
                      <Icon aria-hidden="true" />
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          <section
            className="studio-shell studio-about"
            id="about"
            aria-labelledby="about-title"
          >
            <div
              className="studio-about-image relative isolate aspect-[1.35] overflow-hidden bg-muted"
              data-studio-reveal=""
            >
              <StudioImage
                src="/images/maker-studio.jpg"
                alt={t("aboutImageAlt")}
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 50vw, 620px"
              />
            </div>
            <div className="studio-about-copy" data-studio-reveal="">
              <p className="studio-kicker">{t("aboutKicker")}</p>
              <h2 id="about-title" className="studio-h2 mt-3 mb-4">
                {t("aboutTitle")}
              </h2>
              <div className="flex max-w-136 flex-col gap-3.5 leading-[1.75] text-muted-foreground">
                <p>{t("aboutFirst")}</p>
                <p>{t("aboutSecond")}</p>
              </div>
            </div>
          </section>
          <StudioFaq />
        </main>
      </StudioPageTransition>
      <footer className="studio-footer pt-12">
        <div className="studio-shell">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6 pb-8">
            <div data-studio-reveal="">
              <Wordmark />
              <p className="mt-2 text-[0.78rem] text-[#e0e0d8]">
                {t("footerTagline")}
              </p>
            </div>
            <nav
              aria-label={t("footerNavigation")}
              className="flex flex-wrap gap-x-5 gap-y-3"
              data-studio-reveal=""
            >
              {footerLinks.map(([label, href]) =>
                href.startsWith("/") ? (
                  <Link
                    key={href}
                    href={href}
                    transitionTypes={["studio-nav"]}
                    className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-[#f3bea9]"
                  >
                    {label}
                  </Link>
                ) : (
                  <a
                    key={href}
                    href={href}
                    className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-[#f3bea9]"
                  >
                    {label}
                  </a>
                ),
              )}
              <a
                href="mailto:hello@thestariva.com"
                className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-[#f3bea9]"
              >
                <Mail aria-hidden="true" className="size-3.5" />{" "}
                {t("contactSupport")}
              </a>
            </nav>
          </div>
          <p
            className="border-t border-white/20 py-4 text-[0.78rem] text-[#e0e0d8]"
            data-studio-reveal=""
          >
            {t("copyright", { siteName: SITE_NAME })}
          </p>
        </div>
      </footer>
    </div>
  );
}
