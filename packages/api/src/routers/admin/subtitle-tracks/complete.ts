import { and, eq, LessonSubtitleTrack } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { processSubtitleTrack } from "./shared";

/**
 * Mark a subtitle upload as finished, validate/convert it and publish the
 * normalized WebVTT object.
 *
 * @example client.admin.subtitleTracks.complete({ lessonId, trackId })
 */
export const complete = adminProcedure
  .errors({
    NOT_FOUND: { message: "Субтитры не найдены" },
    CONFLICT: { message: "Эта загрузка уже завершена" },
    INVALID_SUBTITLE: {
      message: "Не удалось прочитать файл субтитров. Проверьте SRT/VTT формат.",
    },
  })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [existing] = await context.db
      .select({
        id: LessonSubtitleTrack.id,
        status: LessonSubtitleTrack.status,
      })
      .from(LessonSubtitleTrack)
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
        ),
      )
      .limit(1);
    if (!existing) throw errors.NOT_FOUND();
    if (existing.status !== "uploading") throw errors.CONFLICT();

    const [track] = await context.db
      .update(LessonSubtitleTrack)
      .set({ status: "processing", error: null })
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
          eq(LessonSubtitleTrack.status, "uploading"),
        ),
      )
      .returning();
    if (!track) throw errors.CONFLICT();

    try {
      return await processSubtitleTrack(context.db, input.trackId);
    } catch {
      throw errors.INVALID_SUBTITLE();
    }
  });
