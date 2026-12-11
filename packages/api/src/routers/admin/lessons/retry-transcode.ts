import { eq, Lesson } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { queueMediaPackageRebuild } from "../audio-tracks/shared";

/**
 * Requeue HLS packaging for a failed or stuck lesson video. The media
 * revision is incremented, so a still-running older worker cannot overwrite
 * the result of this new attempt.
 *
 * @example client.admin.lessons.retryTranscode({ lessonId })
 */
export const retryTranscode = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    CONFLICT: {
      message:
        "HLS можно перезапустить только для загруженного видео в статусе ошибки или обработки",
    },
    SOURCE_MISSING: {
      message:
        "Для этого видео не сохранился исходник. Загрузите видео заново.",
    },
  })
  .input(z.object({ lessonId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!lesson) throw errors.NOT_FOUND();
    if (!lesson.videoSourceKey || !lesson.videoVersion) {
      throw errors.SOURCE_MISSING();
    }
    if (
      lesson.videoStatus !== "failed" &&
      lesson.videoStatus !== "processing"
    ) {
      throw errors.CONFLICT();
    }

    const rebuildState = await queueMediaPackageRebuild(
      context.db,
      input.lessonId,
    );
    if (rebuildState !== "queued") throw errors.CONFLICT();

    const updated = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!updated) throw errors.NOT_FOUND();
    return updated;
  });
