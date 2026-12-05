import { ArrowUpRight, Clock3, FileText, Play } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { SITE_NAME, SITE_URL, SUPPORT_EMAIL } from "~/lib/site";
import {
  breadcrumbNode,
  organizationNode,
  productNode,
  structuredData,
} from "~/lib/structured-data";
import { StudioDestination } from "../../studio-destination";
import { StudioImage } from "../../studio-home";
import { tutorials } from "../../studio-tutorials";

type TutorialProps = Pick<PageProps<"/tutorials/[slug]">, "params">;

export function generateStaticParams() {
  return tutorials.map(({ slug }) => ({ slug }));
}

async function getTutorial(params: TutorialProps["params"]) {
  const { slug } = await params;
  return tutorials.find((tutorial) => tutorial.slug === slug) ?? notFound();
}

export async function generateMetadata({
  params,
}: TutorialProps): Promise<Metadata> {
  const tutorial = await getTutorial(params);
  return {
    title: `${tutorial.title} | ${SITE_NAME}`,
    description: tutorial.description,
    alternates: { canonical: `/tutorials/${tutorial.slug}` },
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
  const tutorial = await getTutorial(params);
  const url = `${SITE_URL}/tutorials/${tutorial.slug}`;

  return (
    <>
      <script type="application/ld+json">
        {structuredData([
          organizationNode(),
          productNode({
            name: tutorial.title,
            description: tutorial.description,
            image: `${SITE_URL}/images/${tutorial.slug}.webp`,
            price: tutorial.price,
            url,
          }),
          breadcrumbNode([
            { name: "Home", item: SITE_URL },
            {
              name: "The masterclasses",
              item: `${SITE_URL}/#tutorials`,
            },
            { name: tutorial.title },
          ]),
        ])}
      </script>
      <ViewTransition enter="studio-lesson-arrive" default="none">
        <article className="studio-lesson">
          <div className="studio-lesson-heading">
            <p className="studio-kicker">
              {tutorial.level} · Masterclass preview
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
                src={`/images/${tutorial.slug}.webp`}
                alt={tutorial.alt}
                sizes="(max-width: 767px) 100vw, 580px"
              />
            </div>
          </ViewTransition>
          <div className="studio-lesson-details">
            <ul
              className="studio-lesson-format"
              aria-label="Course format"
              data-studio-reveal=""
            >
              <li>
                <Play aria-hidden="true" /> {tutorial.lessons} video lessons
              </li>
              <li>
                <Clock3 aria-hidden="true" /> {tutorial.duration}
              </li>
              <li>
                <FileText aria-hidden="true" /> PDF pattern
              </li>
            </ul>
            <dl className="studio-lesson-facts" data-studio-reveal="">
              {[
                ["Cord", tutorial.material],
                ["Measurements", "Inches and millimeters"],
                ["Access", "Lifetime"],
              ].map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="studio-lesson-access" data-studio-reveal="">
              <p className="studio-price">
                ${tutorial.price} <small>USD</small>
              </p>
              <a
                className="studio-button studio-dark"
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(tutorial.title)}`}
              >
                Ask about this class <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
            <Link
              className="studio-text-link"
              href="/dashboard"
              transitionTypes={["studio-nav"]}
              data-studio-reveal=""
            >
              Already have an access code? <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </article>
      </ViewTransition>
    </>
  );
}
