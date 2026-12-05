import { logger } from "@thestariva/config";
import { and, eq, Lesson } from "@thestariva/db";
import { abortMultipartUpload, isNoSuchUploadError } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Abort an in-flight multipart upload (user cancelled) and reset the lesson
 * video state back to `none`.
 *
 * @example client.admin.uploads.abort({ lessonId, uploadId })
 */
export const abort = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    CONFLICT: { message: "Загрузка для этого урока не активна" },
    INTERNAL_SERVER_ERROR: { message: "Не удалось отменить загрузку" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      uploadId: z.string().min(1),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!lesson) throw errors.NOT_FOUND();

    // Abort is idempotent: repeating it after a successful reset is a no-op.
    if (!lesson.videoSourceKey) {
      if (lesson.videoStatus === "none") return { ok: true };
      throw errors.NOT_FOUND();
    }
    if (
      lesson.videoStatus !== "uploading" ||
      lesson.videoUploadId !== input.uploadId
    ) {
      throw errors.CONFLICT();
    }

    try {
      await abortMultipartUpload(lesson.videoSourceKey, input.uploadId);
    } catch (error) {
      if (!isNoSuchUploadError(error)) {
        logger.error("admin.uploads.abort_failed", error, {
          lessonId: input.lessonId,
        });
        throw errors.INTERNAL_SERVER_ERROR();
      }
    }

    await context.db
      .update(Lesson)
      .set({
        videoStatus: "none",
        videoSourceKey: null,
        videoUploadId: null,
        videoVersion: null,
      })
      .where(
        and(
          eq(Lesson.id, lesson.id),
          eq(Lesson.videoUploadId, input.uploadId),
          eq(Lesson.videoStatus, "uploading"),
        ),
      );

    return { ok: true };
  });
