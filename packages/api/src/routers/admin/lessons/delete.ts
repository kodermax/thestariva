import { logger } from "@thestariva/config";
import { eq, Lesson } from "@thestariva/db";
import { abortMultipartUpload, isNoSuchUploadError } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Delete a lesson. Published HLS objects are left behind for now.
 *
 * @example client.admin.lessons.delete({ id })
 */
export const deleteLesson = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    INTERNAL_SERVER_ERROR: { message: "Не удалось отменить активную загрузку" },
  })
  .input(z.object({ id: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.id),
    });
    if (!lesson) throw errors.NOT_FOUND();

    if (
      lesson.videoStatus === "uploading" &&
      lesson.videoSourceKey &&
      lesson.videoUploadId
    ) {
      try {
        await abortMultipartUpload(lesson.videoSourceKey, lesson.videoUploadId);
      } catch (error) {
        if (!isNoSuchUploadError(error)) {
          logger.error("admin.lessons.delete_abort_failed", error, {
            lessonId: lesson.id,
          });
          throw errors.INTERNAL_SERVER_ERROR();
        }
      }
    }

    const [deleted] = await context.db
      .delete(Lesson)
      .where(eq(Lesson.id, input.id))
      .returning({ id: Lesson.id });

    if (!deleted) throw errors.NOT_FOUND();
    return { id: deleted.id };
  });
