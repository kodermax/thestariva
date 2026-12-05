import { eq, Lesson } from "@thestariva/db";
import { presignUploadPart } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Presign one part of an in-flight multipart upload. The browser PUTs the
 * part bytes to the returned URL; R2 answers with the etag needed for
 * `complete`.
 *
 * @example client.admin.uploads.signPart({ lessonId, uploadId, partNumber: 1 })
 */
export const signPart = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    CONFLICT: { message: "Загрузка для этого урока не активна" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      uploadId: z.string().min(1),
      partNumber: z.number().int().min(1).max(10000),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!lesson?.videoSourceKey) throw errors.NOT_FOUND();
    if (
      lesson.videoStatus !== "uploading" ||
      lesson.videoUploadId !== input.uploadId
    ) {
      throw errors.CONFLICT();
    }

    const url = await presignUploadPart(
      lesson.videoSourceKey,
      input.uploadId,
      input.partNumber,
    );
    return { url };
  });
