import { setTimeout as sleep } from "node:timers/promises";

import { logger } from "@thestariva/config";
import { and, asc, closeDb, db, eq, isNotNull, Lesson } from "@thestariva/db";
import { isStorageConfigured } from "@thestariva/storage";

import { transcodeLessonVideo } from "./workflows/transcode-pipeline";

/**
 * Local HLS transcode worker.
 *
 * Production can run with VIDEO_TRANSCODE_MODE=local so completing an upload
 * only moves the lesson to `processing`. This process polls that queue state,
 * downloads the source video, runs the normal ffmpeg pipeline on the machine
 * it is started on, uploads the HLS output and marks the lesson ready/failed.
 *
 * Run from the repository root with `bun video:worker`. Use `--once` to drain
 * the currently queued lessons and exit (useful for smoke checks).
 */

const POLL_INTERVAL_MS = 5_000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 10_000;

const once = process.argv.includes("--once");
let stopping = false;

function requestStop(signal: string): void {
  if (stopping) {
    logger.warn("jobs.local_transcode_worker_force_stop", { signal });
    process.exit(1);
  }
  stopping = true;
  logger.info("jobs.local_transcode_worker_stopping", { signal });
}

process.on("SIGINT", () => requestStop("SIGINT"));
process.on("SIGTERM", () => requestStop("SIGTERM"));

async function findNextLesson(): Promise<
  { id: string; videoVersion: string } | undefined
> {
  const [lesson] = await db
    .select({ id: Lesson.id, videoVersion: Lesson.videoVersion })
    .from(Lesson)
    .where(
      and(
        eq(Lesson.videoStatus, "processing"),
        isNotNull(Lesson.videoSourceKey),
        isNotNull(Lesson.videoVersion),
      ),
    )
    .orderBy(asc(Lesson.createdAt))
    .limit(1);

  if (!lesson?.videoVersion) return undefined;
  return { id: lesson.id, videoVersion: lesson.videoVersion };
}

async function transcodeWithRetry(
  lessonId: string,
  videoVersion: string,
): Promise<void> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    if (stopping) return;
    try {
      await transcodeLessonVideo(lessonId, videoVersion, (message, extra) =>
        logger.info(message, extra),
      );
      return;
    } catch (error) {
      if (attempt === MAX_ATTEMPTS) throw error;
      logger.warn("jobs.local_transcode_retry", {
        lessonId,
        videoVersion,
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
      await sleep(RETRY_DELAY_MS);
    }
  }
}

async function main(): Promise<void> {
  if (!isStorageConfigured()) {
    throw new Error(
      "Object storage is not configured; set the production R2_* variables " +
        "(or AWS_* fallback) before starting the local video worker",
    );
  }

  logger.info("jobs.local_transcode_worker_started", {
    pollIntervalMs: POLL_INTERVAL_MS,
    once,
  });

  for (;;) {
    if (stopping) break;

    let lesson: { id: string; videoVersion: string } | undefined;
    try {
      lesson = await findNextLesson();
    } catch (error) {
      logger.error("jobs.local_transcode_queue_poll_failed", error);
      if (once) throw error;
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    if (!lesson) {
      if (once) break;
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    logger.info("jobs.local_transcode_started", {
      lessonId: lesson.id,
      videoVersion: lesson.videoVersion,
    });
    try {
      await transcodeWithRetry(lesson.id, lesson.videoVersion);
      logger.info("jobs.local_transcode_finished", {
        lessonId: lesson.id,
        videoVersion: lesson.videoVersion,
      });
    } catch (error) {
      // The pipeline has already marked the lesson failed when possible. Keep
      // the worker alive so one broken video does not stop the whole queue.
      logger.error("jobs.local_transcode_failed", error, {
        lessonId: lesson.id,
        videoVersion: lesson.videoVersion,
      });
    }
  }

  logger.info("jobs.local_transcode_worker_stopped");
}

async function run(): Promise<void> {
  try {
    await main();
  } finally {
    await closeDb().catch((error) =>
      logger.warn("jobs.local_transcode_db_close_failed", {
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

run().catch((error) => {
  logger.error("jobs.local_transcode_worker_crashed", error);
  process.exitCode = 1;
});
