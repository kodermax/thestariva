import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CirclePlay,
  CreditCard,
  Mail,
  Sparkles,
  Ticket,
} from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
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
  metadataBase: new URL("https://thestariva.com"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "TheStariva",
    url: "/",
    images: [
      {
        url: "/images/maker-studio.jpg",
        width: 1400,
        height: 933,
        alt: "The maker behind TheStariva in her sunlit studio",
      },
    ],
  },
};

const navigation = [
  ["Tutorials", "#tutorials"],
  ["Cord Calculator", "#calculator"],
  ["How It Works", "#how-it-works"],
  ["About", "#about"],
];

const steps = [
  {
    icon: BookOpen,
    title: "Choose your masterclass",
    description:
      "Browse detailed previews, finished dimensions, and exact cord lists before you buy.",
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

function Wordmark() {
  return (
    <a className="studio-wordmark" href="/" aria-label="TheStariva home">
      <Sparkles aria-hidden="true" />
      THESTARIVA
    </a>
  );
}

async function VisitorNotice() {
  const request = await headers();
  const country =
    request.get("x-vercel-ip-country") ?? request.get("cf-ipcountry");
  return <RegionalNotice isRuVisitor={country?.toUpperCase() === "RU"} />;
}

export default function Page() {
  return (
    <div className="studio">
      <a className="studio-skip" href="#main">
        Skip to content
      </a>
      <Suspense fallback={null}>
        <VisitorNotice />
      </Suspense>
      <header className="studio-header">
        <div className="studio-shell studio-nav">
          <Wordmark />
          <nav aria-label="Main navigation">
            {navigation.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="studio-actions">
            <a className="studio-button studio-outline" href="/dashboard">
              Redeem Code
            </a>
            <a className="studio-button studio-dark" href="/login">
              Studio Login <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>
      <main id="main">
        <section
          className="studio-shell studio-hero"
          aria-labelledby="hero-title"
        >
          <div className="studio-hero-copy">
            <p className="studio-kicker">
              <span className="studio-kicker-dot" aria-hidden="true" />
              <span>
                Handcrafted macramé studio <b aria-hidden="true">·</b> HD video
                + PDF patterns
              </span>
            </p>
            <h1 id="hero-title">
              Master Modern Macramé, <em>One Knot at a Time.</em>
            </h1>
            <p className="studio-intro">
              Step-by-step HD video masterclasses and printable guides designed
              for makers worldwide. Clear instructions in both inches and
              millimeters—no prior experience required.
            </p>
            <div className="studio-hero-actions">
              <a className="studio-button studio-primary" href="#tutorials">
                Explore Tutorials <ArrowDown aria-hidden="true" />
              </a>
              <a className="studio-button studio-outline" href="#how-it-works">
                <CirclePlay aria-hidden="true" /> How It Works
              </a>
            </div>
            <ul className="studio-trust">
              <li>
                <Check aria-hidden="true" />
                Instant Lifetime Access
              </li>
              <li>
                <Check aria-hidden="true" />
                Metric (mm/m) &amp; Imperial (in/ft) Guides
              </li>
              <li>
                <Check aria-hidden="true" />
                Secure Checkout via Boosty (Visa, Mastercard, PayPal)
              </li>
            </ul>
          </div>
          <div className="studio-hero-frame">
            <div className="studio-hero-image">
              <StudioImage
                src="/images/hero-macrame.jpg"
                alt="TheStariva maker beside a hand-knotted macramé tree on a deep teal wall"
                sizes="(max-width: 760px) 100vw, (max-width: 1270px) 44vw, 520px"
                preload
              />
              <div className="studio-preview">
                <CirclePlay aria-hidden="true" />
                <div>
                  <strong>12+ Detailed Video Lessons</strong>
                  <small>Beginner Friendly</small>
                </div>
              </div>
            </div>
          </div>
        </section>
        <TutorialGrid />
        <CordCalculator />
        <section
          className="studio-process"
          id="how-it-works"
          aria-labelledby="process-title"
        >
          <div className="studio-shell studio-section">
            <h2 id="process-title">How It Works</h2>
            <ol className="studio-steps">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <li key={title}>
                  <div className="studio-step-top">
                    <Icon aria-hidden="true" />
                    <span>Step 0{index + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
            <a className="studio-text-link" href="/dashboard">
              Redeem your Studio Access Code <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </section>
        <section
          className="studio-shell studio-section studio-about"
          id="about"
          aria-labelledby="about-title"
        >
          <div className="studio-maker-image">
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
            <h2 id="about-title">
              Meet the maker
              <br /> behind TheStariva.
            </h2>
            <p>
              I teach macramé the way I like to make it, with time to see how
              each knot takes shape. I film from overhead so you can follow
              where every cord goes, and slow down the trickier knots so you can
              practice at your own pace.
            </p>
            <p>
              Every pattern includes imperial and metric measurements, so you
              can work with the tools and cord you already use.
            </p>
          </div>
        </section>
        <StudioFaq />
      </main>
      <footer className="studio-footer">
        <div className="studio-shell">
          <div className="studio-footer-row">
            <div>
              <Wordmark />
              <p>Modern macramé tutorials for makers worldwide.</p>
            </div>
            <nav aria-label="Footer navigation">
              <a href="#tutorials">Tutorials</a>
              <a href="#calculator">Cord Calculator</a>
              <a href="/terms">Terms of Service</a>
              <a href="/privacy">Privacy Policy</a>
              <a href="mailto:hello@thestariva.com">
                <Mail aria-hidden="true" /> Contact Support
              </a>
            </nav>
          </div>
          <p className="studio-copyright">
            © 2026 TheStariva. International Digital Craft Studio. All rights
            reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
