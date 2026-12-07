import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { env, logger } from "@thestariva/config";
import { and, db, eq, Lesson, ne } from "@thestariva/db";
import {
  deleteObject,
  downloadObjectToFile,
  uploadBufferToS3,
} from "@thestariva/storage";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";

const execFileAsync = promisify(execFile);

function ffprobeBinary(): string {
  return env.FFPROBE_PATH ?? ffprobe.path;
}

function ffmpegBinary(): string {
  const binaryPath =
    env.FFMPEG_PATH ?? (ffmpegPath as unknown as string | null);
  if (!binaryPath) {
    throw new Error("ffmpeg binary is not available on this platform");
  }
  return binaryPath;
}

export interface TranscodeVideoInput {
  lessonId: string;
  videoVersion: string;
}

interface Rendition {
  height: number;
  videoBitrate: string;
  audioBitrate: string;
  maxrate: string;
  bufsize: string;
}

/** Bitrate ladder entries, applied top-down depending on the source height. */
const LADDER: Rendition[] = [
  {
    height: 1080,
    videoBitrate: "5000k",
    audioBitrate: "128k",
    maxrate: "5350k",
    bufsize: "7500k",
  },
  {
    height: 720,
    videoBitrate: "2800k",
    audioBitrate: "128k",
    maxrate: "2996k",
    bufsize: "4200k",
  },
  {
    height: 480,
    videoBitrate: "1400k",
    audioBitrate: "128k",
    maxrate: "1498k",
    bufsize: "2100k",
  },
];

interface ProbeResult {
  height: number;
  hasAudio: boolean;
  durationSec: number | null;
}

async function probe(inputPath: string): Promise<ProbeResult> {
  const { stdout } = await execFileAsync(ffprobeBinary(), [
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_streams",
    "-show_format",
    inputPath,
  ]);

  const info = JSON.parse(stdout) as {
    streams?: { codec_type?: string; height?: number }[];
    format?: { duration?: string };
  };

  const video = info.streams?.find((s) => s.codec_type === "video");
  if (!video?.height) throw new Error("No video stream found");

  return {
    height: video.height,
    hasAudio: info.streams?.some((s) => s.codec_type === "audio") ?? false,
    durationSec: info.format?.duration
      ? Math.round(Number(info.format.duration))
      : null,
  };
}

function pickRenditions(sourceHeight: number): Rendition[] {
  // A rendition is included when the source is at least its height (with a
  // small tolerance, e.g. 1080 for a 1072p phone video). Always produces at
  // least the lowest rung, upscaling is avoided by ffmpeg's scale.
  const picked = LADDER.filter((r) => sourceHeight >= r.height - 20);
  const lowest = LADDER[LADDER.length - 1];
  if (!lowest) throw new Error("Bitrate ladder is empty");
  return picked.length > 0 ? picked : [lowest];
}

function buildFfmpegArgs(
  inputPath: string,
  outputDir: string,
  renditions: Rendition[],
  hasAudio: boolean,
): string[] {
  const n = renditions.length;
  const parts: string[] = [
    `[0:v]split=${n}${renditions.map((_, i) => `[v${i}]`).join("")}`,
  ];
  for (const [i, r] of renditions.entries()) {
    // -2 keeps the aspect ratio with an even width; min() never upscales.
    // yuv420p also needs an even height, rounded down but never below 2.
    parts.push(
      `[v${i}]scale=w=-2:h='max(2,floor(min(${r.height},ih)/2)*2)'[v${i}out]`,
    );
  }

  const args = ["-y", "-i", inputPath, "-filter_complex", parts.join(";")];

  for (const [i, r] of renditions.entries()) {
    args.push(
      "-map",
      `[v${i}out]`,
      `-c:v:${i}`,
      "libx264",
      `-b:v:${i}`,
      r.videoBitrate,
      `-maxrate:v:${i}`,
      r.maxrate,
      `-bufsize:v:${i}`,
      r.bufsize,
      "-preset",
      "veryfast",
      "-profile:v",
      "high",
      "-pix_fmt",
      "yuv420p",
      "-g",
      "48",
      "-keyint_min",
      "48",
      "-sc_threshold",
      "0",
    );
    if (hasAudio) {
      args.push("-map", "0:a:0");
    }
  }

  if (hasAudio) {
    args.push("-c:a", "aac", "-b:a", "128k", "-ac", "2");
  }

  const varStreamMap = renditions
    .map((_, i) => (hasAudio ? `v:${i},a:${i}` : `v:${i}`))
    .join(" ");

  args.push(
    "-f",
    "hls",
    "-hls_time",
    "6",
    "-hls_playlist_type",
    "vod",
    "-hls_flags",
    "independent_segments",
    "-master_pl_name",
    "master.m3u8",
    "-var_stream_map",
    varStreamMap,
    "-hls_segment_filename",
    path.join(outputDir, "v%v_seg%05d.ts"),
    path.join(outputDir, "v%v.m3u8"),
  );

  return args;
}

async function uploadHlsDirectory(
  dir: string,
  keyPrefix: string,
): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const filePath = path.join(dir, entry.name);
    const body = await readFile(filePath);
    const contentType = entry.name.endsWith(".m3u8")
      ? "application/vnd.apple.mpegurl"
      : "video/mp2t";
    await uploadBufferToS3(`${keyPrefix}/${entry.name}`, body, {
      contentType,
      cacheControl: entry.name.endsWith(".m3u8")
        ? "public, max-age=60"
        : "public, max-age=31536000, immutable",
    });
  }
}

/**
 * Best-effort removal of the versioned objects this run may have created.
 * Keys include the run's videoVersion, so they cannot belong to the
 * replacement version of the lesson. Returns whether the source was removed.
 */
async function deleteRunArtifacts(
  sourceKey: string,
  hlsDir: string,
  keyPrefix: string,
  context: { lessonId: string; videoVersion: string },
  includeSource: boolean,
): Promise<boolean> {
  const deleteKey = async (key: string) => {
    try {
      await deleteObject(key);
      return true;
    } catch (error) {
      logger.error("jobs.transcode_artifact_cleanup_failed", error, {
        ...context,
        key,
      });
      return false;
    }
  };

  const sourceDeleted = includeSource ? await deleteKey(sourceKey) : false;
  const entries = await readdir(hlsDir, { withFileTypes: true }).catch(
    (error) => {
      logger.error("jobs.transcode_artifact_list_failed", error, {
        ...context,
        keyPrefix,
      });
      return [];
    },
  );
  await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) => deleteKey(`${keyPrefix}/${entry.name}`)),
  );
  return sourceDeleted;
}

/**
 * The actual pipeline, separated from the Trigger.dev wrapper so the inline
 * fallback (`@thestariva/jobs` without a secret key) can run the same code.
 */
export async function transcodeLessonVideo(
  lessonId: string,
  videoVersion: string,
  log: (msg: string, extra?: Record<string, unknown>) => void = (msg, extra) =>
    logger.info("jobs.transcode", { message: msg, ...extra }),
  options: { terminal?: boolean } = {},
): Promise<void> {
  const terminal = options.terminal ?? true;
  const lesson = await db.query.Lesson.findFirst({
    where: eq(Lesson.id, lessonId),
  });

  if (lesson?.videoVersion === videoVersion && lesson.videoStatus === "ready") {
    log("lesson video is already ready", { lessonId, videoVersion });
    return;
  }
  if (!lesson?.videoSourceKey || lesson.videoVersion !== videoVersion) {
    log("lesson missing, has no source video, or was superseded", {
      lessonId,
      videoVersion,
    });
    return;
  }
  const sourceKey = lesson.videoSourceKey;

  const workDir = path.join(tmpdir(), `transcode-${lessonId}-${videoVersion}`);
  const sourcePath = path.join(workDir, "source-video");
  const hlsDir = path.join(workDir, "hls");
  const keyPrefix = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/hls/${videoVersion}`;
  let readyPublished = false;

  const fail = async (error: unknown) => {
    logger.error("jobs.transcode_failed", error, { lessonId, videoVersion });
    if (readyPublished) return;
    const sourceDeleted = await deleteRunArtifacts(
      sourceKey,
      hlsDir,
      keyPrefix,
      { lessonId, videoVersion },
      terminal,
    );
    await db
      .update(Lesson)
      .set({
        videoStatus: "failed",
        ...(sourceDeleted ? { videoSourceKey: null, videoUploadId: null } : {}),
      })
      .where(
        and(
          eq(Lesson.id, lessonId),
          eq(Lesson.videoVersion, videoVersion),
          ne(Lesson.videoStatus, "ready"),
        ),
      );
  };

  try {
    await mkdir(hlsDir, { recursive: true });

    log("downloading source", { key: sourceKey });
    await downloadObjectToFile(sourceKey, sourcePath);
    const sourceStat = await stat(sourcePath);
    log("source downloaded", { bytes: sourceStat.size });

    const info = await probe(sourcePath);
    log("probed", { ...info });

    const renditions = pickRenditions(info.height);
    const args = buildFfmpegArgs(sourcePath, hlsDir, renditions, info.hasAudio);

    log("ffmpeg started", { renditions: renditions.map((r) => r.height) });
    await execFileAsync(ffmpegBinary(), args, {
      maxBuffer: 16 * 1024 * 1024,
    });
    log("ffmpeg finished");

    // Flat layout: v0.m3u8 + v0_seg*.ts per rendition, plus the master
    // playlist ffmpeg wrote next to them.
    await uploadHlsDirectory(hlsDir, keyPrefix);

    const [ready] = await db
      .update(Lesson)
      .set({
        videoStatus: "ready",
        hlsKey: `${keyPrefix}/master.m3u8`,
        ...(info.durationSec ? { durationSec: info.durationSec } : {}),
      })
      .where(
        and(eq(Lesson.id, lessonId), eq(Lesson.videoVersion, videoVersion)),
      )
      .returning({ id: Lesson.id });

    if (!ready) {
      log("transcode finished for a superseded upload", {
        lessonId,
        videoVersion,
      });
      await deleteRunArtifacts(
        sourceKey,
        hlsDir,
        keyPrefix,
        { lessonId, videoVersion },
        true,
      );
      return;
    }
    readyPublished = true;
    log("lesson ready", { lessonId, videoVersion });

    // The lesson is already watchable at this point. Source cleanup is
    // deliberately isolated: a storage/DB hiccup here must not flip the
    // finished HLS output back to failed.
    try {
      await deleteObject(sourceKey);
      await db
        .update(Lesson)
        .set({ videoSourceKey: null })
        .where(
          and(
            eq(Lesson.id, lessonId),
            eq(Lesson.videoVersion, videoVersion),
            eq(Lesson.videoSourceKey, sourceKey),
          ),
        );
    } catch (cleanupError) {
      logger.error("jobs.transcode_source_cleanup_failed", cleanupError, {
        lessonId,
        videoVersion,
        key: sourceKey,
      });
    }
  } catch (error) {
    await fail(error).catch((failureError) =>
      logger.error("jobs.transcode_fail_update_failed", failureError, {
        lessonId,
        videoVersion,
      }),
    );
    throw error;
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
