import { randomUUID } from "node:crypto";

import { logger } from "@thestariva/config";
import { eq, Lesson } from "@thestariva/db";
import {
  abortMultipartUpload,
  createMultipartUpload,
  deleteObject,
  isNoSuchUploadError,
} from "@thestariva/storage";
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

    let createdUploadId: string | undefined;
    let createdUploadKey: string | undefined;
    let replacedSourceKey: string | null = null;
    let replacedUploadId: string | null = null;
    let replacedWasUploading = false;
    const videoVersion = randomUUID();

    try {
      const key = await context.db.transaction(async (tx) => {
        const [lesson] = await tx
          .select()
          .from(Lesson)
          .where(eq(Lesson.id, input.lessonId))
          .for("update");
        if (!lesson) throw errors.NOT_FOUND();

        replacedSourceKey = lesson.videoSourceKey;
        replacedUploadId = lesson.videoUploadId;
        replacedWasUploading = lesson.videoStatus === "uploading";

        // Versioned key: an old upload/transcode can never overwrite or
        // delete the source object of its replacement.
        const key = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/source/${videoVersion}`;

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
            mediaRevision: lesson.mediaRevision + 1,
            fileSizeBytes: input.fileSizeBytes,
            videoError: null,
            // A new upload invalidates the previous transcode.
            hlsKey: null,
          })
          .where(eq(Lesson.id, lesson.id));

        return key;
      });

      // The replacement is committed at this point. Cleaning up the previous
      // multipart session and source object is best-effort: a storage failure
      // here must not roll back or fail the new upload.
      if (replacedSourceKey) {
        if (replacedWasUploading && replacedUploadId) {
          try {
            await abortMultipartUpload(replacedSourceKey, replacedUploadId);
          } catch (error) {
            if (!isNoSuchUploadError(error)) {
              logger.error(
                "admin.uploads.previous_upload_abort_failed",
                error,
                {
                  lessonId: input.lessonId,
                  key: replacedSourceKey,
                },
              );
            }
          }
        }

        try {
          await deleteObject(replacedSourceKey);
        } catch (error) {
          logger.error("admin.uploads.previous_source_delete_failed", error, {
            lessonId: input.lessonId,
            key: replacedSourceKey,
          });
        }
      }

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
