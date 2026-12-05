import { hatchet } from "./client";
import {
  type TranscodeVideoInput,
  transcodeLessonVideo,
} from "./transcode-pipeline";

export type { TranscodeVideoInput };

/**
 * Transcodes an uploaded lesson video into an adaptive HLS ladder and
 * publishes it to object storage.
 *
 * Steps: download source from R2 → probe → ffmpeg (multi-rendition HLS with
 * a master playlist) → upload segments back to R2 → mark the lesson `ready`
 * (or `failed`). Enqueue through `dispatchVideoTranscode` from `@thestariva/jobs`.
 */
export const transcodeVideoTask = hatchet.task({
  name: "transcode-video",
  retries: 1,
  executionTimeout: "6h",
  fn: async (rawInput, ctx) => {
    const input = rawInput as unknown as Partial<TranscodeVideoInput>;
    if (!input.lessonId || !input.videoVersion) {
      throw new Error(
        "Invalid transcode-video input: lessonId and videoVersion are required",
      );
    }
    await transcodeLessonVideo(
      input.lessonId,
      input.videoVersion,
      (msg, extra) => ctx.logger.info(msg, extra),
      { terminal: ctx.retryCount() >= 1 },
    );
    return { lessonId: input.lessonId };
  },
});
