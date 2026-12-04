import { eq, Lesson } from "@acme/db";
import { abortMultipartUpload } from "@acme/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Abort an in-flight multipart upload (user cancelled) and reset the lesson
 * video state back to `none`.
 *
 * @example client.admin.uploads.abort({ lessonId, uploadId })
 */
export const abort = adminProcedure
  .input(
    z.object({
      lessonId: z.uuid(),
      uploadId: z.string().min(1),
    }),
  )
  .handler(async ({ context, input }) => {
    const lesson = await context.db.query.Lesson.findFirst({
      where: eq(Lesson.id, input.lessonId),
    });

    if (lesson?.videoSourceKey) {
      await abortMultipartUpload(lesson.videoSourceKey, input.uploadId).catch(
        () => {
          // Already aborted / completed — nothing to clean up.
        },
      );
      await context.db
        .update(Lesson)
        .set({ videoStatus: "none", videoSourceKey: null })
        .where(eq(Lesson.id, lesson.id));
    }

    return { ok: true };
  });
