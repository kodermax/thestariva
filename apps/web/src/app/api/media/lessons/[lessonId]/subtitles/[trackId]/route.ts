import { logger } from "@thestariva/config";
import { and, db, eq, LessonSubtitleTrack } from "@thestariva/db";
import { getObjectText } from "@thestariva/storage";

import { verifyMediaToken } from "~/lib/media-token";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lessonId: string; trackId: string }> },
) {
  const { lessonId, trackId } = await params;
  const token = new URL(request.url).searchParams.get("token");
  const payload = verifyMediaToken(token);
  if (!payload || payload.lessonId !== lessonId) {
    return new Response("Forbidden", { status: 403 });
  }
  if (
    !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\.vtt$/.test(
      trackId,
    )
  ) {
    return new Response("Not found", { status: 404 });
  }

  const [track] = await db
    .select({ vttKey: LessonSubtitleTrack.vttKey })
    .from(LessonSubtitleTrack)
    .where(
      and(
        eq(LessonSubtitleTrack.id, trackId.slice(0, -4)),
        eq(LessonSubtitleTrack.lessonId, lessonId),
        eq(LessonSubtitleTrack.status, "ready"),
      ),
    )
    .limit(1);
  if (!track?.vttKey) return new Response("Not found", { status: 404 });

  try {
    const subtitles = await getObjectText(track.vttKey);
    return new Response(subtitles, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    logger.error("media.subtitles_failed", error, {
      lessonId,
      objectKey: track.vttKey,
    });
    return new Response("Not found", { status: 404 });
  }
}
