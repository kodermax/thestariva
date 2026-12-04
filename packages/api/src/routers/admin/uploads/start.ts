import { randomUUID } from "node:crypto";

import { eq, Lesson } from "@acme/db";
import {
  abortMultipartUpload,
  createMultipartUpload,
  isNoSuchUploadError,
} from "@acme/storage";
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
    CONFLICT: { message: "Дождитесь окончания обработки текущего видео" },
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

    let createdUploadId: string | undefined;
    let createdUploadKey: string | undefined;
    const videoVersion = randomUUID();

    try {
      const key = await context.db.transaction(async (tx) => {
        const [lesson] = await tx
          .select()
          .from(Lesson)
          .where(eq(Lesson.id, input.lessonId))
          .for("update");
        if (!lesson) throw errors.NOT_FOUND();
        if (lesson.videoStatus === "processing") throw errors.CONFLICT();

        // Versioned key: an old upload/transcode can never overwrite or
        // delete the source object of its replacement.
        const key = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/source/${videoVersion}`;

        if (
          lesson.videoStatus === "uploading" &&
          lesson.videoSourceKey &&
          lesson.videoUploadId
        ) {
          try {
            await abortMultipartUpload(
              lesson.videoSourceKey,
              lesson.videoUploadId,
            );
          } catch (error) {
            if (!isNoSuchUploadError(error)) throw error;
          }
        }

        const { uploadId } = await createMultipartUpload(
          key,
          input.contentType,
        );
        createdUploadId = uploadId;
        createdUploadKey = key;

        await tx
          .update(Lesson)
          .set({
            videoStatus: "uploading",
            videoSourceKey: key,
            videoUploadId: uploadId,
            videoVersion,
            fileSizeBytes: input.fileSizeBytes,
            // A new upload invalidates the previous transcode.
            hlsKey: null,
          })
          .where(eq(Lesson.id, lesson.id));

        return key;
      });

      if (!createdUploadId) throw new Error("Multipart upload was not created");
      return { key, uploadId: createdUploadId };
    } catch (error) {
      // If the transaction failed after the multipart session was created,
      // the database does not reference it — close it before rethrowing.
      if (createdUploadId && createdUploadKey) {
        await abortMultipartUpload(createdUploadKey, createdUploadId).catch(
          () => {},
        );
      }
      throw error;
    }
  });
