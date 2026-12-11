import { db, eq, Lesson } from "@thestariva/db";

import { verifyMediaToken } from "~/lib/media-token";

/**
 * Legacy mp4 playback bridge. Imported videos still live on the old public
 * CDN; this route keeps the same entitlement model as HLS while they are
 * migrated into object storage.
 *
 * Documented exception: the CDN objects themselves are publicly readable, so
 * once a student is redirected the URL can be shared or replayed after the
 * media token expires. This is accepted for the migration period because the
 * same files were already public on the legacy site; the token gate here only
 * prevents casual enumeration of unpublished lessons. Migrate videos into
 * object storage (or signed CDN URLs) before relying on this for real
 * access control of new content.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> },
) {
  const { lessonId } = await params;
  const payload = verifyMediaToken(
    new URL(request.url).searchParams.get("token"),
  );
  if (!payload || payload.lessonId !== lessonId) {
    return new Response("Forbidden", { status: 403 });
  }

  const [lesson] = await db
    .select({ legacyVideoKey: Lesson.legacyVideoKey })
    .from(Lesson)
    .where(eq(Lesson.id, lessonId))
    .limit(1);
  if (!lesson?.legacyVideoKey) {
    return new Response("Not found", { status: 404 });
  }

  const key = lesson.legacyVideoKey.replace(/^\/+/, "");
  // Encode each segment on its own: encodeURI would leave `?`/`#` inside a
  // segment intact and let them turn into query/fragment of the redirect.
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return Response.redirect(`https://cdn.stariva.ru/${encodedKey}`, 307);
}
