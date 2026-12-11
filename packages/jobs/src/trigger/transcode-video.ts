import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";

import type { TranscodeVideoInput } from "../workflows/transcode-pipeline";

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
  run: async (payload: TranscodeVideoInput) => {
    if (!payload.lessonId || !payload.videoVersion) {
      throw new AbortTaskRunError(
        "Invalid transcode-video input: lessonId and videoVersion are required",
      );
    }

    const { transcodeLessonVideo } = await import(
      "../workflows/transcode-pipeline"
    );
    await transcodeLessonVideo(
      payload.lessonId,
      payload.videoVersion,
      (message, extra) => logger.info(message, extra),
      payload.mediaRevision,
    );
    return { lessonId: payload.lessonId };
  },
});
