import { logger } from "@thestariva/config";
import { and, eq, LessonSubtitleTrack, ne } from "@thestariva/db";
import { deleteObject } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/** Delete a subtitle track and both its uploaded source and normalized VTT. */
export const deleteSubtitleTrack = adminProcedure
  .errors({
    NOT_FOUND: { message: "Субтитры не найдены" },
    CONFLICT: { message: "Дождитесь завершения проверки субтитров" },
  })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .select()
      .from(LessonSubtitleTrack)
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
        ),
      )
      .limit(1);
    if (!track) throw errors.NOT_FOUND();
    if (track.status === "processing") throw errors.CONFLICT();

    let cleanupError: unknown;
    for (const key of [track.sourceKey, track.vttKey]) {
      if (!key) continue;
      try {
        await deleteObject(key);
      } catch (error) {
        cleanupError ??= error;
        logger.error("admin.subtitle_tracks.delete_failed", error, {
          trackId: track.id,
          key,
        });
      }
    }
    if (cleanupError) throw cleanupError;

    const [deleted] = await context.db
      .delete(LessonSubtitleTrack)
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
          ne(LessonSubtitleTrack.status, "processing"),
        ),
      )
      .returning();
    if (!deleted) throw errors.CONFLICT();
    return { success: true };
  });
