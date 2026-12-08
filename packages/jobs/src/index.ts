import { env, logger } from "@thestariva/config";
import {
  sendTemplateEmail,
  type TemplateEmail,
  withEmailSubject,
} from "@thestariva/emails";
import { tasks } from "@trigger.dev/sdk";

import type { boostySalesSyncTask } from "./trigger/boosty-sales";
import type { sendEmailTask } from "./trigger/send-email";
import type { transcodeVideoTask } from "./trigger/transcode-video";

/**
 * App-facing entry of `@thestariva/jobs`: safe to import whether or not
 * Trigger.dev is configured. Without TRIGGER_SECRET_KEY the same work runs
 * inline, which keeps local development independent of a Trigger.dev account.
 */

/** Whether background work goes to Trigger.dev (TRIGGER_SECRET_KEY is set). */
export const jobsEnabled = Boolean(env.TRIGGER_SECRET_KEY);

/**
 * Sends a template email via the `send-email` Trigger.dev task (durable, with
 * retries) when Trigger.dev is configured; otherwise — or if enqueueing fails —
 * sends it right away in this process.
 */
export async function dispatchEmail(message: TemplateEmail): Promise<void> {
  const payload = withEmailSubject(message);
  if (jobsEnabled) {
    try {
      await tasks.trigger<typeof sendEmailTask>("send-email", payload);
      return;
    } catch (error) {
      logger.warn("jobs.enqueue_failed", {
        task: "send-email",
        template: message.template,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  await sendTemplateEmail(payload);
}

export interface TranscodeVideoInput {
  lessonId: string;
  videoVersion: string;
  mediaRevision?: number;
}

/**
 * Queues the HLS transcode of an uploaded lesson video via Trigger.dev, or —
 * without TRIGGER_SECRET_KEY — runs it in this process in the background
 * (local development). With VIDEO_TRANSCODE_MODE=local the database row itself
 * is the queue: `packages/jobs/src/local-transcode-worker.ts` polls it and
 * transcodes on the machine where that worker runs. Fire-and-forget either
 * way: transcoding takes minutes.
 */
export async function dispatchVideoTranscode(
  input: TranscodeVideoInput,
): Promise<void> {
  if (env.VIDEO_TRANSCODE_MODE === "local") {
    logger.info("jobs.video_transcode_waiting_for_local_worker", {
      lessonId: input.lessonId,
      videoVersion: input.videoVersion,
    });
    return;
  }

  if (jobsEnabled) {
    try {
      await tasks.trigger<typeof transcodeVideoTask>(
        "transcode-video",
        { ...input },
        {
          idempotencyKey: `transcode-video/${input.lessonId}/${input.videoVersion}/${input.mediaRevision ?? 0}`,
        },
      );
      return;
    } catch (error) {
      logger.warn("jobs.enqueue_failed", {
        task: "transcode-video",
        lessonId: input.lessonId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const { transcodeLessonVideo } = await import(
    "./workflows/transcode-pipeline"
  );
  // Inline fallback: deliberately not awaited — the upload request must not
  // block on a multi-minute ffmpeg run.
  void transcodeLessonVideo(
    input.lessonId,
    input.videoVersion,
    undefined,
    input.mediaRevision,
  ).catch((error) =>
    logger.error("jobs.transcode_inline_failed", error, {
      lessonId: input.lessonId,
    }),
  );
}

/**
 * Runs the Boosty sales sync (new purchases → activation code emails) via
 * Trigger.dev when configured, otherwise inline in this process. Triggered by
 * the Resend inbound webhook whenever a purchase notification email arrives.
 */
export async function dispatchBoostySalesSync(): Promise<void> {
  if (jobsEnabled) {
    try {
      // Trigger.dev retries the task itself. Once enqueueing succeeds the
      // webhook can return immediately instead of holding Resend open while
      // the Boosty API is crawled.
      await tasks.trigger<typeof boostySalesSyncTask>(
        "boosty-sales-sync",
        undefined,
      );
      return;
    } catch (error) {
      logger.warn("jobs.enqueue_failed", {
        task: "boosty-sales-sync",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const { syncBoostySales } = await import("./workflows/boosty-sync");
  await syncBoostySales();
}
