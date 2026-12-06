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
    <div className="studio studio-home min-h-screen bg-background text-foreground">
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
            <div className="studio-shell grid items-center gap-[clamp(1.75rem,4vw,4.5rem)] py-[clamp(1.5rem,3vw,3.25rem)] max-[760px]:gap-[1.55rem] max-[760px]:pt-8 max-[760px]:pb-5 min-[761px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              <div>
                <p className="studio-kicker motion-safe:animate-[studio-rise_650ms_var(--studio-ease)_backwards]">
                  {t("kicker")}
                </p>
                <h1
                  id="hero-title"
                  className="studio-h1 mt-[1.2rem] mb-[1.8rem] max-[760px]:mt-4 max-[760px]:mb-5 max-[760px]:text-[clamp(4rem,15vw,6.7rem)] motion-safe:animate-[studio-rise_650ms_var(--studio-ease)_backwards] motion-safe:[animation-delay:80ms]"
                >
                  {t("heroTitleStart")}{" "}
                  <span className="block text-primary">
                    {t("heroTitleAccent")}
                  </span>
                </h1>
                <p className="studio-intro max-w-96 leading-[1.6] max-[760px]:text-base motion-safe:animate-[studio-rise_650ms_var(--studio-ease)_backwards] motion-safe:[animation-delay:160ms]">
                  {t("intro")}
                </p>
                <div className="mt-[1.6rem] flex flex-wrap items-center gap-x-[1.4rem] gap-y-[0.85rem] max-[760px]:mt-[1.15rem] max-[760px]:gap-x-[0.85rem] max-[760px]:gap-y-[0.45rem] motion-safe:animate-[studio-rise_650ms_var(--studio-ease)_backwards] motion-safe:[animation-delay:240ms]">
                  <a
                    className="studio-button studio-primary max-[760px]:min-h-12 max-[760px]:px-[0.9rem]"
                    href="#tutorials"
                  >
                    {t("exploreMasterclasses")} <ArrowDown aria-hidden="true" />
                  </a>
                  <a className="studio-text-link min-h-11" href="#how-it-works">
                    {t("howItWorks")} <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </div>
              <FeaturedProjects items={catalog} />
            </div>
            <ul className="studio-shell grid grid-cols-3 border-y border-border py-[1.15rem] text-muted-foreground max-[760px]:grid-cols-1 max-[760px]:py-0">
              {trustItems.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center justify-center gap-[0.65rem] border-border text-[0.8rem] max-[760px]:min-h-[2.65rem] max-[760px]:justify-start max-[760px]:gap-[0.7rem] max-[760px]:border-t max-[760px]:first:border-t-0 min-[761px]:border-s min-[761px]:first:border-s-0 [&_svg]:size-4 [&_svg]:flex-none [&_svg]:text-primary"
                  data-studio-reveal=""
                >
                  <Icon aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </section>
          <TutorialGrid items={catalog} />
          <section
            className="border-y border-border bg-[#e9ebdd]"
            id="how-it-works"
            aria-labelledby="process-title"
          >
            <div className="studio-shell grid grid-cols-1 items-start gap-y-[1.8rem] py-[clamp(3.5rem,6vw,6rem)] min-[761px]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] min-[761px]:gap-[clamp(1.5rem,6vw,6rem)]">
              <div
                className="grid justify-items-start gap-[1.45rem]"
                data-studio-reveal=""
              >
                <h2
                  id="process-title"
                  className="studio-h2 [text-wrap:initial]"
                >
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
                  <li
                    key={title}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-[0.55rem] border-t border-[#b5bdab] py-5 min-[761px]:gap-[0.7rem]"
                    data-studio-reveal=""
                  >
                    <span
                      className="pt-[0.3rem] text-[0.82rem] font-[650] text-primary"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="studio-h3">{title}</h3>
                      <p className="mt-[0.45rem] text-[0.9rem] leading-[1.6] text-muted-foreground">
                        {description}
                      </p>
                    </div>
                    <div className="grid size-10 place-items-center rounded-full bg-studio-cream text-primary min-[761px]:size-[2.8rem] [&_svg]:size-[1.12rem]">
                      <Icon aria-hidden="true" />
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          <section
            className="studio-shell my-[clamp(3rem,7vw,7rem)] grid grid-cols-1 items-stretch overflow-hidden rounded-[0.55rem] bg-studio-night text-studio-cream [--muted-foreground:#d8ddcf] [--primary:var(--studio-lime)] [--ring:var(--studio-lime)] min-[761px]:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]"
            id="about"
            aria-labelledby="about-title"
          >
            <div
              className="group/about relative isolate aspect-[1.35] overflow-hidden bg-muted"
              data-studio-reveal=""
            >
              <StudioImage
                src="/images/maker-studio.jpg"
                alt={t("aboutImageAlt")}
                className="motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease) motion-safe:group-hover/about:scale-[1.045]"
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 50vw, 620px"
              />
            </div>
            <div
              className="self-center p-[clamp(1.25rem,5vw,2.2rem)] min-[761px]:p-[clamp(1.5rem,4vw,4rem)]"
              data-studio-reveal=""
            >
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
      <footer className="bg-studio-night pt-12 text-studio-cream [--ring:var(--studio-lime)]">
        <div className="studio-shell">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6 pb-8">
            <div data-studio-reveal="">
              <Wordmark iconClassName="bg-studio-lime text-studio-night" />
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
                href="mailto:info@thestariva.com"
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
