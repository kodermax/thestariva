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
        <div className="studio-cover rounded-xl">
          <StudioImage
            src={`/images/${tutorial.slug}.webp`}
            alt={tutorial.alt}
            sizes="(max-width: 767px) 100vw, 580px"
          />
        </div>
        <div className="grid justify-items-start gap-5">
          <p className="studio-kicker">
            {tutorial.level} · Masterclass preview
          </p>
          <h1 className="studio-destination-title">{tutorial.title}</h1>
          <p className="studio-intro">{tutorial.description}</p>
          <dl className="grid gap-3">
            <div>
              <dt className="font-semibold">Course format</dt>
              <dd>
                {tutorial.lessons} video lessons · {tutorial.duration} · PDF
                pattern
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Recommended cord</dt>
              <dd>{tutorial.material}</dd>
            </div>
            <div>
              <dt className="font-semibold">Listed price</dt>
              <dd>${tutorial.price} USD</dd>
            </div>
          </dl>
          <a
            className="studio-button studio-primary"
            href={`mailto:hello@thestariva.com?subject=${encodeURIComponent(tutorial.title)}`}
          >
            Ask about this masterclass
          </a>
          <a className="studio-text-link" href="/dashboard">
            Already have an access code?
          </a>
        </div>
      </article>
    </StudioDestination>
  );
}
