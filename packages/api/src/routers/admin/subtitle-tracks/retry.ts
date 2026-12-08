import { and, eq, LessonSubtitleTrack } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { processSubtitleTrack } from "./shared";

/** Retry conversion after a transient storage/processing failure. */
export const retry = adminProcedure
  .errors({
    CONFLICT: { message: "Повторять можно только failed-дорожку" },
    INVALID_SUBTITLE: {
      message: "Не удалось прочитать файл субтитров. Проверьте SRT/VTT формат.",
    },
  })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .update(LessonSubtitleTrack)
      .set({ status: "processing", error: null })
      .where(
        and(
          eq(LessonSubtitleTrack.id, input.trackId),
          eq(LessonSubtitleTrack.lessonId, input.lessonId),
          eq(LessonSubtitleTrack.status, "failed"),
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
