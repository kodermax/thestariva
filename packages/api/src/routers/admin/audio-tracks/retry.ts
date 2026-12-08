import { and, eq, LessonAudioTrack } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { queueMediaPackageRebuild } from "./shared";

/**
 * Retry packaging of a failed audio track. The MP3 source is kept in storage,
 * so no re-upload is required.
 *
 * @example client.admin.audioTracks.retry({ lessonId, trackId })
 */
export const retry = adminProcedure
  .errors({
    NOT_FOUND: { message: "Аудиодорожка не найдена" },
    CONFLICT: { message: "Повторять можно только failed-дорожку" },
    SOURCE_MISSING: {
      message:
        "Для этого старого видео не сохранился исходник. Загрузите видео заново, затем добавьте аудиодорожку.",
    },
  })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .update(LessonAudioTrack)
      .set({ status: "processing", error: null })
      .where(
        and(
          eq(LessonAudioTrack.id, input.trackId),
          eq(LessonAudioTrack.lessonId, input.lessonId),
          eq(LessonAudioTrack.status, "failed"),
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
