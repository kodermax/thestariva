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
import Link from "next/link";
import { Suspense } from "react";
import { SITE_NAME } from "~/lib/site";
import {
  organizationNode,
  structuredData,
  websiteNode,
} from "~/lib/structured-data";
import { StudioHeader, Wordmark } from "./studio-header";
import {
  FeaturedProjects,
  RegionalNotice,
  StudioFaq,
  StudioImage,
  TutorialGrid,
} from "./studio-home";
import { StudioPageTransition } from "./studio-page-transition";

const title = `Modern Macramé Video Tutorials & PDF Patterns | ${SITE_NAME}`;
const description =
  "Learn modern macramé with step-by-step HD video tutorials and printable PDF patterns in imperial and metric units.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  // The image itself comes from app/opengraph-image.tsx.
  openGraph: {
    title,
    description,
    type: "website",
    siteName: SITE_NAME,
    url: "/",
  },
};

const steps = [
  {
    icon: BookOpen,
    title: "Choose your masterclass",
    description: "Browse detailed previews before you buy.",
  },
  {
    icon: CreditCard,
    title: "Check out securely on Boosty",
    description:
      "Pay in USD or EUR using international Visa, Mastercard, or PayPal. Your unique Studio Access Code is inside the post.",
  },
  {
    icon: Ticket,
    title: "Get access to your tutorial",
    description:
      "Visit Redeem Code for help activating access to your HD video lessons and downloadable PDF patterns.",
  },
];

async function VisitorNotice() {
  const request = await headers();
  const country =
    request.get("x-vercel-ip-country") ?? request.get("cf-ipcountry");
  return <RegionalNotice isRuVisitor={country?.toUpperCase() === "RU"} />;
}

const trustItems = [
  { icon: BookOpen, label: "Lifetime access to videos & PDFs" },
  { icon: Ruler, label: "Metric & imperial measurements" },
  { icon: CreditCard, label: "Secure checkout via Boosty" },
];

const footerLinks = [
  ["Tutorials", "#tutorials"],
  ["Terms of Service", "/terms"],
  ["Privacy Policy", "/privacy"],
] as const;

export default function Page() {
  return (
    <div className="studio studio-home">
      <script type="application/ld+json">
        {structuredData([organizationNode(), websiteNode()])}
      </script>
      <a
        className="fixed top-2 left-2 z-20 -translate-y-[150%] bg-background px-4 py-3 focus:translate-y-0"
        href="#main"
      >
        Skip to content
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
                <p className="studio-kicker">Online macramé masterclasses</p>
                <h1 id="hero-title" className="studio-h1">
                  Knot by <span>knot.</span>
                </h1>
                <p className="studio-intro">
                  Turn simple cord into sculptural pieces with step-by-step
                  video lessons and printable patterns.
                </p>
                <div className="studio-hero-actions">
                  <a className="studio-button studio-primary" href="#tutorials">
                    Explore masterclasses <ArrowDown aria-hidden="true" />
                  </a>
                  <a className="studio-text-link" href="#how-it-works">
                    How it works <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </div>
              <FeaturedProjects />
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
          <TutorialGrid />
          <section
            className="studio-process"
            id="how-it-works"
            aria-labelledby="process-title"
          >
            <div className="studio-shell studio-process-layout">
              <div className="studio-process-heading" data-studio-reveal="">
                <h2 id="process-title" className="studio-h2">
                  From pattern to piece
                </h2>
                <Link
                  className="studio-button studio-outline"
                  href="/dashboard"
                  transitionTypes={["studio-nav"]}
                >
                  Redeem your access code <ArrowRight aria-hidden="true" />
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
                alt="The maker behind The Stariva seated in her sunlit craft studio"
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 50vw, 620px"
              />
            </div>
            <div className="studio-about-copy" data-studio-reveal="">
              <p className="studio-kicker">Behind the studio</p>
              <h2 id="about-title" className="studio-h2 mt-3 mb-4">
                Meet the maker.
              </h2>
              <div className="flex max-w-[34rem] flex-col gap-3.5 leading-[1.75] text-muted-foreground">
                <p>
                  I teach macramé the way I like to make it, with time to see
                  how each knot takes shape. I film from overhead so you can
                  follow where every cord goes, and slow down the trickier knots
                  so you can practice at your own pace.
                </p>
                <p>
                  Every pattern includes imperial and metric measurements, so
                  you can work with the tools and cord you already use.
                </p>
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
                Modern macramé tutorials for makers worldwide.
              </p>
            </div>
            <nav
              aria-label="Footer navigation"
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
                <Mail aria-hidden="true" className="size-3.5" /> Contact Support
              </a>
            </nav>
          </div>
          <p
            className="border-t border-white/20 py-4 text-[0.78rem] text-[#e0e0d8]"
            data-studio-reveal=""
          >
            © 2026 {SITE_NAME}. International Digital Craft Studio. All rights
            reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
