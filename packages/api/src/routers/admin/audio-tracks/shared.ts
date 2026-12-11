import { logger } from "@thestariva/config";
import type { db } from "@thestariva/db";
import { and, eq, Lesson, ne, sql } from "@thestariva/db";
import { dispatchVideoTranscode } from "@thestariva/jobs";

type Db = typeof db;

export type MediaPackageRebuildState =
  | "queued"
  | "waiting-for-video"
  | "source-missing";

/**
 * Mark the current media package stale and queue its rebuild when the lesson
 * has an uploaded source. While a new video is still uploading there is
 * nothing to process yet — completing that upload picks up all audio tracks.
 * Lessons transcoded before source retention do not have `videoSourceKey`;
 * they must be re-uploaded before alternate audio can be packaged.
 */
export async function queueMediaPackageRebuild(
  database: Db,
  lessonId: string,
): Promise<MediaPackageRebuildState> {
  const [current] = await database
    .select({
      videoStatus: Lesson.videoStatus,
      videoSourceKey: Lesson.videoSourceKey,
      videoVersion: Lesson.videoVersion,
      hlsKey: Lesson.hlsKey,
    })
    .from(Lesson)
    .where(eq(Lesson.id, lessonId))
    .limit(1);

  if (!current?.videoVersion) return "waiting-for-video";
  if (!current.videoSourceKey) {
    return current.hlsKey ? "source-missing" : "waiting-for-video";
  }
  if (current.videoStatus === "uploading") return "waiting-for-video";

  const [lesson] = await database
    .update(Lesson)
    .set({
      mediaRevision: sql`${Lesson.mediaRevision} + 1`,
      videoStatus: "processing",
      videoError: null,
    })
    .where(
      and(
        eq(Lesson.id, lessonId),
        ne(Lesson.videoStatus, "uploading"),
        eq(Lesson.videoVersion, current.videoVersion),
      ),
    )
    .returning({
      id: Lesson.id,
      videoVersion: Lesson.videoVersion,
      mediaRevision: Lesson.mediaRevision,
    });

  if (!lesson?.videoVersion) return "waiting-for-video";

  try {
    await dispatchVideoTranscode({
      lessonId: lesson.id,
      videoVersion: lesson.videoVersion,
      mediaRevision: lesson.mediaRevision,
    });
  } catch (error) {
    logger.error("admin.audio_tracks.media_rebuild_dispatch_failed", error, {
      lessonId: lesson.id,
      videoVersion: lesson.videoVersion,
    });
    throw error;
  }

  return "queued";
}

export function normalizeAudioLanguage(language: string) {
  return language.trim().toLowerCase();
}
