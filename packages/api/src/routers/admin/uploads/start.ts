import { eq, Lesson } from "@acme/db";
import { createMultipartUpload } from "@acme/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Begin a multipart upload of a lesson video straight to R2.
 *
 * Returns the object key and upload id; the client then fetches a presigned
 * URL per part (`signPart`) and PUTs the parts directly to R2. Parts must be
 * 5 MiB–5 GiB except the last one.
 *
 * @example client.admin.uploads.start({ lessonId, contentType: "video/mp4", fileSizeBytes })
 */
export const start = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    BAD_REQUEST: { message: "Неподдерживаемый тип файла" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      contentType: z.string().max(128),
      fileSizeBytes: z.number().int().positive(),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (!input.contentType.startsWith("video/")) {
      throw errors.BAD_REQUEST();
    }

    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });
    if (!lesson) throw errors.NOT_FOUND();

    // Stable key: re-uploading replaces the previous source object.
    const key = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/source`;
    const { uploadId } = await createMultipartUpload(key, input.contentType);

    await context.db
      .update(Lesson)
      .set({
        videoStatus: "uploading",
        videoSourceKey: key,
        fileSizeBytes: input.fileSizeBytes,
        // A new upload invalidates the previous transcode.
        hlsKey: null,
      })
      .where(eq(Lesson.id, lesson.id));

    return { key, uploadId };
  });
