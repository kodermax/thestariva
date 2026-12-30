import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CreditCard,
  Download,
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
  const tools = await getTranslations("StudioTools");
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
    await getPublishedMasterclasses(locale as Locale),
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
            <div className="studio-shell relative isolate grid overflow-hidden rounded-[2rem] bg-clay min-[761px]:grid-cols-2">
              <div className="relative self-center px-[clamp(1.4rem,5vw,5rem)] py-[clamp(2rem,4vw,4rem)] min-[761px]:pr-5">
                <p className="text-sm font-semibold text-primary">
                  {t("kicker")}
                </p>
                <h1
                  id="hero-title"
                  className="studio-title relative my-6 font-serif"
                >
                  {t("heroTitleStart")}{" "}
                  <span className="block w-fit relative">
                    {t("heroTitleAccent")}
                    <svg
                      aria-hidden="true"
                      className="absolute left-full top-1/4 z-1 w-[3.4em] pointer-events-none"
                      viewBox="0 0 380 120"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    >
                      <path d="M16 74 C86 80 166 12 131 9 C94 6 100 112 162 95 C208 82 246 -3 221 9 C201 18 189 115 275 65 Q310 46 368 54" />
                      <path d="M16 80 C89 86 175 9 132 3 C86 -3 93 117 163 101 C217 88 256 -9 219 3 C193 13 182 123 278 71 Q311 52 368 60" />
                    </svg>
                  </span>
                </h1>
                <p className="max-w-100 leading-relaxed text-foreground/80 min-[1100px]:text-lg">
                  {t("intro")}
                </p>
                <div className="mt-[1.8rem] flex flex-wrap items-center gap-x-[1.4rem] gap-y-[0.85rem] max-[760px]:mt-5 max-[760px]:gap-x-[0.85rem] max-[760px]:gap-y-[0.45rem]">
                  <a
                    className="studio-button studio-dark max-[760px]:min-h-12 max-[760px]:px-[0.9rem]"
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
            <ul className="studio-shell grid grid-cols-3 gap-3 border-b border-border py-6 text-foreground">
              {trustItems.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center justify-center gap-3 text-center text-sm font-medium max-[760px]:flex-col max-[760px]:justify-start max-[760px]:text-xs max-[760px]:[overflow-wrap:anywhere] [&_svg]:size-5 [&_svg]:flex-none [&_svg]:text-primary"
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
            className="border-y border-studio-night bg-studio-night text-studio-cream [--border:rgb(245_241_232/16%)] [--muted-foreground:#c9c1b3] [--primary:var(--studio-lime)] [--ring:var(--studio-lime)]"
            id="how-it-works"
            aria-labelledby="process-title"
          >
            <div className="studio-shell grid grid-cols-1 items-start gap-y-8 py-[clamp(4rem,7vw,7rem)] min-[761px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] min-[761px]:gap-[clamp(2rem,6vw,6rem)]">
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
                  className="studio-button border-white/24 text-studio-cream hover:bg-white/8"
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
                    className="grid grid-cols-[minmax(3.6rem,auto)_minmax(0,1fr)] gap-[0.85rem] border-t border-white/14 py-6 min-[761px]:gap-[1.15rem]"
                    data-studio-reveal=""
                  >
                    <div className="flex items-start gap-[0.55rem] pt-[0.2rem] text-studio-lime">
                      <span
                        className="font-serif text-[1.8rem] leading-none font-[520] tracking-[-0.03em]"
                        aria-hidden="true"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <Icon aria-hidden="true" className="mt-[0.2rem] size-4" />
                    </div>
                    <div>
                      <h3 className="studio-h3">{title}</h3>
                      <p className="mt-[0.45rem] max-w-136 text-[0.92rem] leading-[1.65] text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          <section
            className="studio-shell my-[clamp(4rem,7vw,7.5rem)] grid grid-cols-1 items-center gap-[clamp(2rem,5vw,5rem)] min-[761px]:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]"
            id="about"
            aria-labelledby="about-title"
          >
            <div
              className="group/about relative isolate aspect-[1.34] overflow-hidden rounded-3xl studio-image-backdrop"
              data-studio-reveal=""
            >
              <StudioImage
                src="/images/maker-studio.jpg"
                alt={t("aboutImageAlt")}
                className="object-cover motion-safe:transition-transform motion-safe:duration-650 motion-safe:ease-(--studio-ease) motion-safe:group-hover/about:scale-[1.025]"
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 58vw, 730px"
              />
            </div>
            <div data-studio-reveal="">
              <p className="studio-kicker">{t("aboutKicker")}</p>
              <h2 id="about-title" className="studio-h2 mt-4 mb-5">
                {t("aboutTitle")}
              </h2>
              <div className="flex max-w-136 flex-col gap-4 border-l border-border pl-[clamp(1rem,2.5vw,1.75rem)] leading-[1.78] text-muted-foreground">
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
              <Wordmark iconClassName="text-studio-lime" />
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
                    className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-studio-lime"
                  >
                    {label}
                  </Link>
                ) : (
                  <a
                    key={href}
                    href={href}
                    className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-studio-lime"
                  >
                    {label}
                  </a>
                ),
              )}
              <a
                href="mailto:info@thestariva.com"
                className="inline-flex items-center gap-1.5 text-[0.83rem] font-medium hover:text-studio-lime"
              >
                <Mail aria-hidden="true" className="size-3.5" />{" "}
                {t("contactSupport")}
              </a>
            </nav>
          </div>
          <details className="mb-5 max-w-xl text-sm [@media(display-mode:standalone)]:hidden">
            <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 font-semibold text-studio-lime [&::-webkit-details-marker]:hidden">
              <Download aria-hidden="true" className="size-4" />
              {tools("install")}
            </summary>
            <p className="leading-relaxed">{tools("installHint")}</p>
          </details>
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
