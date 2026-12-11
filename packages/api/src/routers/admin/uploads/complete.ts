import { logger } from "@thestariva/config";
import { and, eq, Lesson } from "@thestariva/db";
import { dispatchVideoTranscode } from "@thestariva/jobs";
import { completeMultipartUpload } from "@thestariva/storage";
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
    let updated: typeof Lesson.$inferSelect | undefined;

    await context.db.transaction(async (tx) => {
      const [lesson] = await tx
        .select()
        .from(Lesson)
        .where(eq(Lesson.id, input.lessonId))
        .for("update");

      if (!lesson?.videoSourceKey) throw errors.NOT_FOUND();
      if (
        lesson.videoStatus !== "uploading" ||
        lesson.videoUploadId !== input.uploadId ||
        !lesson.videoVersion
      ) {
        throw errors.CONFLICT();
      }

      await completeMultipartUpload(
        lesson.videoSourceKey,
        input.uploadId,
        input.parts,
      );

      [updated] = await tx
        .update(Lesson)
        .set({
          videoStatus: "processing",
          videoError: null,
          ...(input.durationSec ? { durationSec: input.durationSec } : {}),
        })
        .where(
          and(
            eq(Lesson.id, lesson.id),
            eq(Lesson.videoUploadId, input.uploadId),
            eq(Lesson.videoStatus, "uploading"),
          ),
        )
        .returning();

      if (!updated) throw new Error("Update returned no row");
    });

    if (!updated?.videoVersion) {
      throw new Error("Completed upload has no video version");
    }

    const lessonId = updated.id;
    const videoVersion = updated.videoVersion;

    try {
      await dispatchVideoTranscode({
        lessonId,
        videoVersion,
        mediaRevision: updated.mediaRevision,
      });
    } catch (error) {
      logger.error("admin.uploads.transcode_dispatch_failed", error, {
        lessonId,
        videoVersion,
      });
      await context.db
        .update(Lesson)
        .set({
          videoStatus: "failed",
          videoError: error instanceof Error ? error.message : String(error),
        })
        .where(
          and(
            eq(Lesson.id, lessonId),
            eq(Lesson.videoVersion, videoVersion),
            eq(Lesson.videoStatus, "processing"),
          ),
        )
        .catch((updateError) =>
          logger.error(
            "admin.uploads.transcode_failure_update_failed",
            updateError,
            { lessonId, videoVersion },
          ),
        );
      throw error;
    }

    return updated;
  });
