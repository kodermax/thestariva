import { verifyMediaToken } from "@thestariva/api";
import { db, eq, Lesson } from "@thestariva/db";

/**
 * Legacy mp4 playback bridge. Imported videos still live on the old public
 * CDN; this route keeps the same entitlement model as HLS while they are
 * migrated into object storage.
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
  return Response.redirect(`https://cdn.stariva.ru/${encodeURI(key)}`, 307);
}
