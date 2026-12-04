import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CirclePlay,
  CreditCard,
  Mail,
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
  CordCalculator,
  RegionalNotice,
  StudioFaq,
  StudioImage,
  TutorialGrid,
} from "./studio-home";

const title = "Modern Macramé Video Tutorials & PDF Patterns | TheStariva";
const description =
  "Learn modern macramé with step-by-step HD video tutorials and printable PDF patterns in imperial and metric units. Plan your next project with our free cord length calculator.";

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
  "Lifetime Access",
  "Metric (mm/m) & Imperial (in/ft) Guides",
  "Secure Checkout via Boosty (Visa, Mastercard, PayPal)",
];

const footerLinks = [
  ["Tutorials", "#tutorials"],
  ["Cord Calculator", "#calculator"],
  ["Terms of Service", "/terms"],
  ["Privacy Policy", "/privacy"],
] as const;

export default function Page() {
  return (
    <div className="studio">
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
      <main id="main">
        <section
          className="studio-shell grid items-center gap-6 py-[clamp(2rem,4vw,3.75rem)] min-[761px]:grid-cols-[1.12fr_1fr] min-[761px]:gap-8 lg:gap-16"
          aria-labelledby="hero-title"
        >
          <div>
            <p className="studio-kicker">
              <span className="studio-kicker-dot" aria-hidden="true" />
              <span>
                Handcrafted macramé studio <b aria-hidden="true">·</b> HD video
                + PDF patterns
              </span>
            </p>
            <h1 id="hero-title" className="studio-h1 my-5">
              Master Modern Macramé,{" "}
              <em className="block font-medium text-primary">
                One Knot at a Time.
              </em>
            </h1>
            <p className="studio-intro">
              Step-by-step HD video masterclasses and printable guides designed
              for makers worldwide. Clear instructions in both inches and
              millimeters—no prior experience required.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a className="studio-button studio-primary" href="#tutorials">
                Explore Tutorials <ArrowDown aria-hidden="true" />
              </a>
              <a className="studio-button studio-outline" href="#how-it-works">
                <CirclePlay aria-hidden="true" /> How It Works
              </a>
            </div>
            <ul className="mt-7 flex list-none flex-col gap-2.5 p-0 text-[0.87rem] text-secondary-foreground">
              {trustItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-sage"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[1.3rem] border p-2 shadow-[0_24px_48px_-24px_rgb(35_37_36/0.22)] min-[761px]:w-full max-[760px]:max-w-lg">
            <div className="relative isolate aspect-[1/1.095] overflow-hidden rounded-[0.9rem] bg-muted">
              <StudioImage
                src="/images/hero-macrame.jpg"
                alt="TheStariva maker beside a hand-knotted macramé tree on a deep teal wall"
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 44vw, 520px"
                className="object-[center_10%]"
                preload
              />
              <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-[0.65rem] border border-white/60 bg-background/90 px-3.5 py-2.5 backdrop-blur-md">
                <CirclePlay
                  aria-hidden="true"
                  className="size-7 text-primary"
                />
                <div>
                  <strong className="block text-[0.82rem]">
                    12+ Detailed Video Lessons
                  </strong>
                  <small className="text-[0.72rem] text-muted-foreground">
                    Beginner Friendly
                  </small>
                </div>
              </div>
            </div>
          </div>
        </section>
        <TutorialGrid />
        <CordCalculator />
        <section
          className="bg-muted"
          id="how-it-works"
          aria-labelledby="process-title"
        >
          <div className="studio-shell py-[clamp(3.75rem,7vw,7rem)]">
            <h2 id="process-title" className="studio-h2">
              How It Works
            </h2>
            <ol className="my-10 grid list-none grid-cols-1 gap-5 p-0 min-[641px]:grid-cols-3 min-[641px]:gap-6">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <li
                  key={title}
                  className="rounded-2xl border bg-background px-6 py-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgb(35_37_36/0.3)]"
                >
                  <div className="mb-4 flex items-center gap-3 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-primary">
                    <Icon
                      aria-hidden="true"
                      className="box-content size-5 rounded-xl bg-clay/20 p-2.5 text-primary"
                    />
                    <span>Step 0{index + 1}</span>
                  </div>
                  <h3 className="studio-h3">{title}</h3>
                  <p className="mt-2.5 max-w-[25rem] text-[0.93rem] leading-[1.75] text-muted-foreground">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
            <Link className="studio-text-link" href="/dashboard">
              Redeem your Studio Access Code <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
        <section
          className="studio-shell grid items-center gap-6 py-[clamp(3.75rem,7vw,7rem)] min-[761px]:grid-cols-[1.2fr_1fr] min-[761px]:gap-10 lg:gap-20"
          id="about"
          aria-labelledby="about-title"
        >
          <div className="relative isolate aspect-[1.45] overflow-hidden rounded-[0.95rem] bg-muted">
            <StudioImage
              src="/images/maker-studio.jpg"
              alt="The maker behind TheStariva seated in her sunlit craft studio"
              sizes="(max-width: 760px) 100vw, (max-width: 1270px) 50vw, 620px"
            />
          </div>
          <div>
            <p className="studio-kicker">
              <span className="studio-kicker-dot" aria-hidden="true" /> Behind
              the studio
            </p>
            <h2 id="about-title" className="studio-h2 mt-3 mb-4">
              Meet the maker
              <br /> behind TheStariva.
            </h2>
            <div className="max-w-[34rem] space-y-3.5 leading-[1.75] text-muted-foreground">
              <p>
                I teach macramé the way I like to make it, with time to see how
                each knot takes shape. I film from overhead so you can follow
                where every cord goes, and slow down the trickier knots so you
                can practice at your own pace.
              </p>
              <p>
                Every pattern includes imperial and metric measurements, so you
                can work with the tools and cord you already use.
              </p>
            </div>
          </div>
        </section>
        <StudioFaq />
      </main>
      <footer className="bg-pine-deep pt-10 text-[#faf8f5]">
        <div className="studio-shell">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6 pb-8">
            <div className="[&_a_svg]:text-[#e6a98f]">
              <Wordmark />
              <p className="mt-2 text-[0.78rem] text-[#e0e0d8]">
                Modern macramé tutorials for makers worldwide.
              </p>
            </div>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap gap-x-5 gap-y-3"
            >
              {footerLinks.map(([label, href]) =>
                href.startsWith("/") ? (
                  <Link
                    key={href}
                    href={href}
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
          <p className="border-t border-white/20 py-4 text-[0.78rem] text-[#e0e0d8]">
            © 2026 TheStariva. International Digital Craft Studio. All rights
            reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
