import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { type Locale, routing } from "~/i18n/routing";
import { BrandMark, CREAM, INK, MUTED, OLIVE } from "~/lib/brand";
import {
  formatDuration,
  formatPrice,
  localizeMasterclass,
} from "~/lib/masterclasses";
import { getPublishedMasterclass } from "~/lib/masterclasses.server";
import { SITE_NAME } from "~/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateImageMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return [];
  const raw = await getPublishedMasterclass(slug, locale as Locale);
  if (!raw) return [];
  const tutorial = localizeMasterclass(raw, locale as Locale);

  return [
    {
      id: tutorial.slug,
      alt: `${tutorial.title} | ${SITE_NAME}`,
      size,
    },
  ];
}

/**
 * satori cannot decode WebP, so cover photos for these cards live as JPEG in
 * public/images/og; a tutorial without one gets a text-only card. Reading them
 * is disk IO, which Cache Components only allow inside `use cache`, and only
 * serializable values may leave that scope.
 */
async function renderCard(
  slug: string,
  locale: Locale,
  lessonsLabel: string,
  levelLabel: string,
  freeLabel: string,
): Promise<ArrayBuffer | null> {
  "use cache";
  const raw = await getPublishedMasterclass(slug, locale as Locale);
  if (!raw) return null;
  const tutorial = localizeMasterclass(raw, locale);

  const cover = await readFile(
    join(process.cwd(), "public", "images", "og", `${tutorial.slug}.jpg`),
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  // A data URL is the only image source both React's types and satori accept.
  const photo = cover
    ? `data:image/jpeg;base64,${cover.toString("base64")}`
    : null;

  // satori lays out real elements only, so this is a flex column, not a fragment.
  const details = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 28,
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          color: OLIVE,
          display: "flex",
          fontSize: 28,
          gap: 12,
        }}
      >
        <BrandMark size={32} color={OLIVE} />
        {SITE_NAME}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 68,
          fontWeight: 600,
          letterSpacing: -2,
          lineHeight: 1.08,
        }}
      >
        {tutorial.title}
      </div>
      <div style={{ color: MUTED, display: "flex", fontSize: 30 }}>
        {levelLabel} · {lessonsLabel} ·{" "}
        {formatDuration(tutorial.durationSec, locale)}
      </div>
      <div style={{ color: OLIVE, display: "flex", fontSize: 48 }}>
        {tutorial.priceCents === 0
          ? freeLabel
          : formatPrice(tutorial.priceCents, tutorial.currency, locale)}
      </div>
    </div>
  );

  const image = new ImageResponse(
    <div
      style={{
        background: CREAM,
        color: INK,
        display: "flex",
        height: "100%",
        width: "100%",
      }}
    >
      {photo ? (
        [
          /* biome-ignore lint/performance/noImgElement: satori needs raw image bytes, not next/image */
          <img
            key="photo"
            src={photo}
            width={630}
            height={630}
            style={{ objectFit: "cover" }}
            alt={tutorial.title}
          />,
          <div
            key="details"
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "0 64px",
              width: 570,
            }}
          >
            {details}
          </div>,
        ]
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 120px",
            width: "100%",
          }}
        >
          {details}
        </div>
      )}
    </div>,
    { ...size },
  );
  return image.arrayBuffer();
}

// With `generateImageMetadata`, Next passes `id` as a promise.
export default async function OpenGraphImage({
  params,
  id,
}: {
  params: Promise<{ locale: string; slug: string }>;
  id: Promise<string>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return new Response("Not found", { status: 404 });
  }
  const t = await getTranslations({ locale, namespace: "Tutorial" });
  const tHome = await getTranslations({ locale, namespace: "Home" });
  const slug = await id;
  const raw = await getPublishedMasterclass(slug, locale as Locale);
  const levelLabels = {
    beginner: tHome("difficultyBeginner"),
    intermediate: tHome("difficultyIntermediate"),
    advanced: tHome("difficultyAdvanced"),
  } as const;
  const image = raw
    ? await renderCard(
        slug,
        locale,
        t("videoLessons", { count: raw.lessonsCount }),
        levelLabels[raw.level],
        tHome("priceFree"),
      )
    : null;
  return image
    ? new Response(image, { headers: { "Content-Type": contentType } })
    : new Response("Not found", { status: 404 });
}
