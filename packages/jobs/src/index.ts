import { env, logger } from "@thestariva/config";
import {
  sendTemplateEmail,
  type TemplateEmail,
  withEmailSubject,
} from "@thestariva/emails";

/**
 * App-facing entry of `@thestariva/jobs`: safe to import whether or not Hatchet is
 * configured. The Hatchet client (`./workflows`) is loaded lazily, only when
 * HATCHET_CLIENT_TOKEN is set — creating it without a token throws.
 */

/** Whether background work goes to Hatchet (HATCHET_CLIENT_TOKEN is set). */
export const jobsEnabled = Boolean(env.HATCHET_CLIENT_TOKEN);

/**
 * Sends a template email via the `send-email` Hatchet task (durable, with
 * retries) when Hatchet is configured; otherwise — or if enqueueing fails —
 * sends it right away in this process.
 */
export async function dispatchEmail(message: TemplateEmail): Promise<void> {
  const payload = withEmailSubject(message);
  if (jobsEnabled) {
    try {
      const { sendEmailTask } = await import("./workflows/send-email");
      await sendEmailTask.runNoWait(payload);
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
 * Queues the HLS transcode of an uploaded lesson video via Hatchet, or —
 * without HATCHET_CLIENT_TOKEN — runs it in this process in the background
 * (local development). Fire-and-forget either way: transcoding takes minutes.
 */
export async function dispatchVideoTranscode(
  input: TranscodeVideoInput,
): Promise<void> {
  if (jobsEnabled) {
    try {
      const { transcodeVideoTask } = await import(
        "./workflows/transcode-video"
      );
      await transcodeVideoTask.runNoWait({ ...input });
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
  void transcodeLessonVideo(input.lessonId, input.videoVersion).catch((error) =>
    logger.error("jobs.transcode_inline_failed", error, {
      lessonId: input.lessonId,
    }),
  );
}

/**
 * Runs the Boosty sales sync (new purchases → activation code emails) via
 * Hatchet when configured, otherwise inline in this process. Triggered by the
 * Resend inbound webhook whenever a purchase notification email arrives.
 */
export async function dispatchBoostySalesSync(): Promise<void> {
  if (jobsEnabled) {
    try {
      const { boostySalesSyncTask } = await import("./workflows/boosty-sales");
      // Awaiting the run (not runNoWait) lets a failed sync propagate to the
      // inbound webhook, which answers 500 so Resend retries the delivery.
      await boostySalesSyncTask.run({});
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
