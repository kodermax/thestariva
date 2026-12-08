import { logger } from "@thestariva/config";
import { and, eq, LessonSubtitleTrack } from "@thestariva/db";
import { deleteObject } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/** Delete a subtitle track and both its uploaded source and normalized VTT. */
export const deleteSubtitleTrack = adminProcedure
  .errors({ NOT_FOUND: { message: "Субтитры не найдены" } })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .delete(LessonSubtitleTrack)
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
        ),
      )
      .returning();
    if (!track) throw errors.NOT_FOUND();

    for (const key of [track.sourceKey, track.vttKey]) {
      if (!key) continue;
      try {
        await deleteObject(key);
      } catch (error) {
        logger.error("admin.subtitle_tracks.delete_failed", error, {
          trackId: track.id,
          key,
        });
      }
    }
    return { success: true };
  });
