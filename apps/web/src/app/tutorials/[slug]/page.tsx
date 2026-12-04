import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioDestination } from "../../studio-destination";
import { StudioImage } from "../../studio-home";
import { tutorials } from "../../studio-tutorials";

type TutorialProps = PageProps<"/tutorials/[slug]">;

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
    title: `${tutorial.title} | TheStariva`,
    description: tutorial.description,
  };
}

export default async function TutorialPage({ params }: TutorialProps) {
  const tutorial = await getTutorial(params);

  return (
    <StudioDestination backToTutorials>
      <article className="grid items-start gap-8 md:grid-cols-2 lg:gap-16">
        <div className="relative isolate aspect-[4/5] overflow-hidden rounded-xl bg-muted">
          <StudioImage
            src={`/images/${tutorial.slug}.webp`}
            alt={tutorial.alt}
            sizes="(max-width: 767px) 100vw, 580px"
          />
        </div>
        <div className="grid w-full justify-items-start gap-5">
          <p className="studio-kicker">
            {tutorial.level} · Masterclass preview
          </p>
          <h1 className="studio-destination-title">{tutorial.title}</h1>
          <p className="studio-intro">{tutorial.description}</p>
          <dl className="my-2 grid w-full">
            {[
              [
                "Course format",
                `${tutorial.lessons} video lessons · ${tutorial.duration} · PDF pattern`,
              ],
              ["Recommended cord", tutorial.material],
              ["Access", "Lifetime, in inches and millimeters"],
            ].map(([term, value]) => (
              <div
                key={term}
                className="grid grid-cols-1 items-baseline gap-x-4 gap-y-0.5 border-t py-3 last:border-b min-[641px]:grid-cols-[10rem_1fr]"
              >
                <dt className="text-[0.82rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  {term}
                </dt>
                <dd className="text-[0.95rem]">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-[0.9rem] border bg-muted px-6 py-4">
            <p className="font-serif text-[2.6rem] leading-none font-semibold max-sm:text-4xl">
              ${tutorial.price}{" "}
              <small className="font-sans text-[0.8rem] font-medium tracking-wide text-muted-foreground">
                USD
              </small>
            </p>
            <a
              className="studio-button studio-primary"
              href={`mailto:hello@thestariva.com?subject=${encodeURIComponent(tutorial.title)}`}
            >
              Ask about this masterclass
            </a>
          </div>
          <a className="studio-text-link" href="/dashboard">
            Already have an access code?
          </a>
        </div>
      </article>
    </StudioDestination>
  );
}
