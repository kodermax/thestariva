import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";

import {
  type TranscodeVideoInput,
  transcodeLessonVideo,
} from "../workflows/transcode-pipeline";

export type { TranscodeVideoInput };

/**
 * Transcodes an uploaded lesson video into an adaptive HLS ladder and
 * publishes it to object storage.
 *
 * Steps: download source from R2 → probe → ffmpeg (multi-rendition HLS with
 * a master playlist) → upload segments back to R2 → mark the lesson `ready`
 * (or `failed`). Enqueue through `dispatchVideoTranscode` from `@thestariva/jobs`.
 */
export const transcodeVideoTask = task({
  id: "transcode-video",
  machine: "large-1x",
  maxDuration: 6 * 60 * 60,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 60_000,
    randomize: true,
  },
  run: async (payload: TranscodeVideoInput, { ctx }) => {
    if (!payload.lessonId || !payload.videoVersion) {
      throw new AbortTaskRunError(
        "Invalid transcode-video input: lessonId and videoVersion are required",
      );
    }

    await transcodeLessonVideo(
      payload.lessonId,
      payload.videoVersion,
      (message, extra) => logger.info(message, extra),
      // The source object is removed only on the final attempt: earlier
      // failures leave it in place so the retry can download it again.
      { terminal: ctx.attempt.number > 1 },
    );
    return { lessonId: payload.lessonId };
  },
});
