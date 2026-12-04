import { eq, Lesson } from "@acme/db";
import { dispatchVideoTranscode } from "@acme/jobs";
import { completeMultipartUpload } from "@acme/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Finish a multipart upload: assembles the object in R2 from the uploaded
 * parts, moves the lesson to `processing` and queues the HLS transcode.
 *
 * @example client.admin.uploads.complete({ lessonId, uploadId, parts: [{ partNumber: 1, etag }] })
 */
export const complete = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    CONFLICT: { message: "Загрузка для этого урока не активна" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      uploadId: z.string().min(1),
      parts: z
        .object({
          partNumber: z.number().int().min(1),
          etag: z.string().min(1),
        })
        .array()
        .min(1),
      durationSec: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!lesson?.videoSourceKey) throw errors.NOT_FOUND();
    if (lesson.videoStatus !== "uploading") throw errors.CONFLICT();

    await completeMultipartUpload(
      lesson.videoSourceKey,
      input.uploadId,
      input.parts,
    );

    const [updated] = await context.db
      .update(Lesson)
      .set({
        videoStatus: "processing",
        ...(input.durationSec ? { durationSec: input.durationSec } : {}),
      })
      .where(eq(Lesson.id, lesson.id))
      .returning();

    if (!updated) throw new Error("Update returned no row");

    await dispatchVideoTranscode({ lessonId: lesson.id });

    return updated;
  });
