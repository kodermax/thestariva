import { and, eq, LessonAudioTrack } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { queueMediaPackageRebuild } from "./shared";

/**
 * Mark a browser MP3 upload as finished and queue packaging of its HLS audio
 * rendition. Video segments are reused; the media worker only encodes the new
 * audio and rewrites `master.m3u8`.
 *
 * @example client.admin.audioTracks.complete({ lessonId, trackId, durationSec })
 */
export const complete = adminProcedure
  .errors({
    NOT_FOUND: { message: "Аудиодорожка не найдена" },
    CONFLICT: { message: "Эта загрузка уже завершена" },
    SOURCE_MISSING: {
      message:
        "Для этого старого видео не сохранился исходник. Загрузите видео заново, затем добавьте аудиодорожку.",
    },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      trackId: z.uuid(),
      durationSec: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .update(LessonAudioTrack)
      .set({
        status: "processing",
        error: null,
        ...(input.durationSec ? { durationSec: input.durationSec } : {}),
      })
      .where(
        and(
          eq(LessonAudioTrack.id, input.trackId),
          eq(LessonAudioTrack.lessonId, input.lessonId),
          eq(LessonAudioTrack.status, "uploading"),
        ),
      )
      .returning();

    if (!track) {
      const [existing] = await context.db
        .select({ id: LessonAudioTrack.id })
        .from(LessonAudioTrack)
        .where(
          and(
            eq(LessonAudioTrack.id, input.trackId),
            eq(LessonAudioTrack.lessonId, input.lessonId),
          ),
        );
      if (!existing) throw errors.NOT_FOUND();
      throw errors.CONFLICT();
    }

    let rebuildState: Awaited<ReturnType<typeof queueMediaPackageRebuild>>;
    try {
      rebuildState = await queueMediaPackageRebuild(context.db, input.lessonId);
    } catch (error) {
      await context.db
        .update(LessonAudioTrack)
        .set({
          status: "failed",
          error:
            "Не удалось поставить дорожку в очередь обработки. Повторите попытку.",
        })
        .where(eq(LessonAudioTrack.id, input.trackId));
      throw error;
    }
    if (rebuildState === "source-missing") {
      await context.db
        .update(LessonAudioTrack)
        .set({
          status: "failed",
          error:
            "Исходное видео было удалено старой версией транскодера. Загрузите видео заново, затем повторите обработку дорожки.",
        })
        .where(eq(LessonAudioTrack.id, input.trackId));
      throw errors.SOURCE_MISSING();
    }
    return { ...track, rebuildState };
  });
