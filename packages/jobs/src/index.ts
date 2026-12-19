import { env, logger } from "@thestariva/config";
import {
  sendTemplateEmail,
  type TemplateEmail,
  withEmailSubject,
} from "@thestariva/emails";
import { tasks } from "@trigger.dev/sdk";

import type { boostySalesSyncTask } from "./trigger/boosty-sales";
import type { sendEmailTask } from "./trigger/send-email";

/**
 * App-facing entry of `@thestariva/jobs`: safe to import whether or not
 * Trigger.dev is configured. Without TRIGGER_SECRET_KEY email and Boosty work
 * runs inline, keeping local development independent of a Trigger.dev account;
 * video transcoding is always left to the dedicated local worker.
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
}

/**
 * Leaves the HLS transcode of an uploaded lesson video to the local worker.
 * The database row itself is the queue: callers set the lesson to
 * `processing`, and `packages/jobs/src/local-transcode-worker.ts` polls that
 * state and transcodes on the machine where it runs. This deliberately never
 * goes through Trigger.dev: ffmpeg transcoding is too heavy for cloud runs.
 */
export async function dispatchVideoTranscode(
  input: TranscodeVideoInput,
): Promise<void> {
  if (!input.lessonId || !input.videoVersion) {
    throw new Error(
      "Invalid video transcode input: lessonId and videoVersion are required",
    );
  }

  logger.info("jobs.video_transcode_waiting_for_local_worker", {
    lessonId: input.lessonId,
    videoVersion: input.videoVersion,
  });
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
