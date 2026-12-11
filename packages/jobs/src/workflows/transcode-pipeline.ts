import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { env, logger } from "@thestariva/config";
import {
  and,
  db,
  eq,
  Lesson,
  LessonAudioTrack,
  ne,
  sql,
  withAdvisoryLock,
} from "@thestariva/db";
import {
  deleteObject,
  downloadObjectToFile,
  getObjectText,
  objectExists,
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
  mediaRevision?: number;
}

interface Rendition {
  height: number;
  videoBitrate: string;
  maxrate: string;
  bufsize: string;
}

/** Bitrate ladder entries, applied top-down depending on the source height. */
const LADDER: Rendition[] = [
  {
    height: 1080,
    videoBitrate: "5000k",
    maxrate: "5350k",
    bufsize: "7500k",
  },
  {
    height: 720,
    videoBitrate: "2800k",
    maxrate: "2996k",
    bufsize: "4200k",
  },
  {
    height: 480,
    videoBitrate: "1400k",
    maxrate: "1498k",
    bufsize: "2100k",
  },
];

interface ProbeResult {
  height: number;
  hasAudio: boolean;
  durationSec: number | null;
}

interface AudioProbeResult {
  durationSec: number | null;
}

interface MasterAudioTrack {
  id: string;
  language: string;
  name: string;
}

interface LocalFile {
  filePath: string;
  key: string;
}

const SOURCE_AUDIO_TRACK_ID = "source";
const SOURCE_AUDIO_LANGUAGE = "ru";
const AUDIO_GROUP_ID = "audio";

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

async function probeAudio(inputPath: string): Promise<AudioProbeResult> {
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
    streams?: { codec_type?: string }[];
    format?: { duration?: string };
  };
  if (!info.streams?.some((stream) => stream.codec_type === "audio")) {
    throw new Error("No audio stream found");
  }

  return {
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

function buildVideoFfmpegArgs(
  inputPath: string,
  outputDir: string,
  renditions: Rendition[],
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
  }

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
    "video-master.m3u8",
    "-var_stream_map",
    renditions.map((_, i) => `v:${i}`).join(" "),
    "-hls_segment_filename",
    path.join(outputDir, "v%v_seg%05d.ts"),
    path.join(outputDir, "v%v.m3u8"),
  );

  return args;
}

function buildAudioFfmpegArgs(inputPath: string, outputDir: string): string[] {
  return [
    "-y",
    "-i",
    inputPath,
    "-map",
    "0:a:0",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-ac",
    "2",
    "-f",
    "hls",
    "-hls_time",
    "6",
    "-hls_playlist_type",
    "vod",
    "-hls_flags",
    "independent_segments",
    "-hls_segment_filename",
    path.join(outputDir, "seg%05d.ts"),
    path.join(outputDir, "index.m3u8"),
  ];
}

function appendTail(buffer: string, chunk: Uint8Array, maxLength: number) {
  return (buffer + Buffer.from(chunk).toString("utf8")).slice(-maxLength);
}

function runFfmpeg(args: string[]): Promise<void> {
  const command = ffmpegBinary();
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdoutTail = "";
    let stderrTail = "";
    child.stdout?.on("data", (chunk: Uint8Array) => {
      stdoutTail = appendTail(stdoutTail, chunk, 4096);
    });
    child.stderr?.on("data", (chunk: Uint8Array) => {
      stderrTail = appendTail(stderrTail, chunk, 8192);
    });
    child.on("error", reject);
    child.on("close", (exitCode, signal) => {
      if (exitCode === 0) {
        resolve();
        return;
      }
      const error = new Error(
        `ffmpeg exited with ${signal ? `signal ${signal}` : `code ${exitCode}`}`,
      ) as Error & {
        exitCode: number | null;
        signal: NodeJS.Signals | null;
        stdout: string;
        stderr: string;
      };
      error.exitCode = exitCode;
      error.signal = signal;
      error.stdout = stdoutTail;
      error.stderr = stderrTail;
      reject(error);
    });
  });
}

async function encodeVideoRenditions(
  inputPath: string,
  outputDir: string,
  renditions: Rendition[],
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  await runFfmpeg(buildVideoFfmpegArgs(inputPath, outputDir, renditions));
}

async function encodeAudioRendition(
  inputPath: string,
  outputDir: string,
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  await runFfmpeg(buildAudioFfmpegArgs(inputPath, outputDir));
}

function baseLanguage(language: string): string {
  return language.toLowerCase().split("-")[0] ?? language.toLowerCase();
}

function languageDisplayName(language: string): string {
  try {
    const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
    return displayNames.of(language) ?? language;
  } catch {
    return language;
  }
}

function hlsQuotedValue(value: string): string {
  return [...value]
    .filter(
      (char) =>
        char !== '"' &&
        char !== String.fromCharCode(92) &&
        char !== String.fromCharCode(13) &&
        char !== String.fromCharCode(10),
    )
    .join("");
}

function addAudioCodecAndBandwidth(attributes: string): string {
  const withBandwidth = attributes.replace(
    /BANDWIDTH=(\d+)/,
    (_match, bandwidth: string) => `BANDWIDTH=${Number(bandwidth) + 128_000}`,
  );
  return withBandwidth.replace(/CODECS="([^"]+)"/, (_match, codecs: string) => {
    if (codecs.includes("mp4a")) return `CODECS="${codecs}"`;
    return `CODECS="${codecs},mp4a.40.2"`;
  });
}

function parseVideoVariants(videoMaster: string) {
  const lines = videoMaster
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const variants: { attributes: string; uri: string }[] = [];

  for (const [index, line] of lines.entries()) {
    if (!line.startsWith("#EXT-X-STREAM-INF:")) continue;
    const uri = lines[index + 1];
    if (!uri || uri.startsWith("#")) continue;
    variants.push({
      attributes: line.slice("#EXT-X-STREAM-INF:".length),
      uri,
    });
  }

  if (variants.length === 0) {
    throw new Error("Generated video master playlist has no variants");
  }
  return variants;
}

/**
 * A variant playlist is uploaded only after every media segment upload has
 * completed, so the presence of all variant playlists is a compact reuse
 * check for the video-only ladder. This also lets a superseded first encode
 * donate its already uploaded video segments to the next audio-only pass.
 */
async function videoRenditionsExist(
  videoMaster: string,
  keyPrefix: string,
): Promise<boolean> {
  const variants = parseVideoVariants(videoMaster);
  const exists = await Promise.all(
    variants.map((variant) =>
      objectExists(`${keyPrefix}/video/${variant.uri}`),
    ),
  );
  return exists.every(Boolean);
}

/**
 * Combine ffmpeg's video-only variant master with manually described
 * alternate audio renditions. English is the static HLS default when present:
 * it is the safest choice for an international visitor whose language we do
 * not know. The player may still override it with the account language.
 */
function buildMasterPlaylist(
  videoMaster: string,
  audioTracks: MasterAudioTrack[],
): string {
  const variants = parseVideoVariants(videoMaster);
  const output = ["#EXTM3U", "#EXT-X-VERSION:6"];

  if (audioTracks.length > 0) {
    const englishTrack = audioTracks.find(
      (track) => baseLanguage(track.language) === "en",
    );
    const defaultTrack = englishTrack ?? audioTracks[0];

    for (const track of audioTracks) {
      const attributes = [
        "TYPE=AUDIO",
        `GROUP-ID="${AUDIO_GROUP_ID}"`,
        `NAME="${hlsQuotedValue(track.name)}"`,
        `LANGUAGE="${hlsQuotedValue(track.language)}"`,
        `DEFAULT=${track === defaultTrack ? "YES" : "NO"}`,
        "AUTOSELECT=YES",
        `URI="audio/${track.id}/index.m3u8"`,
      ];
      output.push(`#EXT-X-MEDIA:${attributes.join(",")}`);
    }
  }

  for (const variant of variants) {
    const attributes =
      audioTracks.length > 0
        ? `${addAudioCodecAndBandwidth(variant.attributes)},AUDIO="${AUDIO_GROUP_ID}"`
        : variant.attributes;
    output.push(`#EXT-X-STREAM-INF:${attributes}`);
    output.push(`video/${variant.uri}`);
  }

  return `${output.join("\n")}\n`;
}

async function collectFiles(dir: string, relative = ""): Promise<LocalFile[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: LocalFile[] = [];

  for (const entry of entries) {
    const filePath = path.join(dir, entry.name);
    const key = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(filePath, key)));
    } else if (entry.isFile()) {
      files.push({ filePath, key });
    }
  }

  return files;
}

function contentTypeForHlsFile(name: string): string {
  if (name.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  if (name.endsWith(".m4s")) return "video/iso.segment";
  return "video/mp2t";
}

async function uploadFiles(files: LocalFile[], keyPrefix: string) {
  const concurrency = 6;
  for (let index = 0; index < files.length; index += concurrency) {
    await Promise.all(
      files.slice(index, index + concurrency).map(async (file) => {
        const body = await readFile(file.filePath);
        await uploadBufferToS3(`${keyPrefix}/${file.key}`, body, {
          contentType: contentTypeForHlsFile(file.key),
          cacheControl: file.key.endsWith(".m3u8")
            ? "public, max-age=60"
            : "public, max-age=31536000, immutable",
        });
      }),
    );
  }
}

/**
 * Upload a generated HLS tree. `master.m3u8` goes last: before it is replaced
 * players keep using the previous coherent package, so a failure halfway
 * through uploading new audio cannot leave a half-written master behind.
 */
async function uploadHlsDirectory(
  dir: string,
  keyPrefix: string,
  publishMaster?: (masterFiles: LocalFile[]) => Promise<boolean>,
): Promise<boolean> {
  const files = await collectFiles(dir);
  const masterFiles = files.filter((file) => file.key === "master.m3u8");
  const playlistFiles = files.filter(
    (file) => file.key !== "master.m3u8" && file.key.endsWith(".m3u8"),
  );
  const mediaFiles = files.filter((file) => !file.key.endsWith(".m3u8"));
  await uploadFiles(mediaFiles, keyPrefix);
  await uploadFiles(playlistFiles, keyPrefix);
  if (publishMaster) return publishMaster(masterFiles);
  await uploadFiles(masterFiles, keyPrefix);
  return true;
}

/**
 * Best-effort removal of the versioned objects this run may have created.
 * Keys include the run's videoVersion, so they cannot belong to the
 * replacement version of the lesson.
 */
async function deleteRunArtifacts(
  hlsDir: string,
  keyPrefix: string,
  context: { lessonId: string; videoVersion: string; mediaRevision: number },
): Promise<void> {
  const livePackagePrefix = `${keyPrefix}/`;
  let currentLesson: { hlsKey: string | null } | undefined;
  try {
    [currentLesson] = await db
      .select({ hlsKey: Lesson.hlsKey })
      .from(Lesson)
      .where(eq(Lesson.id, context.lessonId))
      .limit(1);
  } catch (error) {
    logger.error("jobs.transcode_live_master_check_failed", error, context);
    return;
  }
  if (currentLesson?.hlsKey?.startsWith(livePackagePrefix)) {
    logger.warn("jobs.transcode_artifact_cleanup_skipped_live_package", {
      ...context,
      keyPrefix,
    });
    return;
  }

  const deleteKey = async (key: string) => {
    try {
      await deleteObject(key);
    } catch (error) {
      logger.error("jobs.transcode_artifact_cleanup_failed", error, {
        ...context,
        key,
      });
    }
  };

  const files = await collectFiles(hlsDir).catch((error) => {
    logger.error("jobs.transcode_artifact_list_failed", error, {
      ...context,
      keyPrefix,
    });
    return [] as LocalFile[];
  });
  await Promise.all(
    files.map((file) =>
      deleteKey(
        `${keyPrefix}/${
          file.key === "master.m3u8"
            ? `master-r${context.mediaRevision}.m3u8`
            : file.key
        }`,
      ),
    ),
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface MediaRevisionContext {
  lessonId: string;
  videoVersion: string;
  mediaRevision: number;
}

function lessonRevisionMatches(context: MediaRevisionContext) {
  return sql`exists (
    select 1 from ${Lesson}
    where ${Lesson.id} = ${context.lessonId}
      and ${Lesson.videoVersion} = ${context.videoVersion}
      and ${Lesson.mediaRevision} = ${context.mediaRevision}
  )`;
}

/**
 * ffmpeg failures are almost useless without the encoder's stderr tail, so
 * persist enough of it for an admin to distinguish a broken source, a missing
 * binary, a storage problem and a machine/resource failure.
 */
function errorDetails(error: unknown, maxLength = 4000): string {
  const message = errorMessage(error);
  const stderr = (error as { stderr?: unknown })?.stderr;
  const stderrText =
    typeof stderr === "string"
      ? stderr.trim()
      : stderr instanceof Uint8Array
        ? Buffer.from(stderr).toString("utf8").trim()
        : "";
  if (!stderrText || message.includes(stderrText)) {
    return message.slice(-maxLength);
  }
  const stderrBudget = maxLength - message.length - 1;
  if (stderrBudget <= 0) return message.slice(0, maxLength);
  return `${message}\n${stderrText.slice(-stderrBudget)}`;
}

function isDurationCompatible(
  videoDurationSec: number | null,
  audioDurationSec: number | null,
): boolean {
  if (videoDurationSec === null || audioDurationSec === null) return false;
  const toleranceSec = Math.max(3, videoDurationSec * 0.02);
  return Math.abs(videoDurationSec - audioDurationSec) <= toleranceSec;
}

async function loadExternalAudioTracks(lessonId: string) {
  const tracks = await db
    .select()
    .from(LessonAudioTrack)
    .where(
      and(
        eq(LessonAudioTrack.lessonId, lessonId),
        ne(LessonAudioTrack.status, "uploading"),
      ),
    );

  return tracks.sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.language.localeCompare(b.language) ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

async function markTrackFailed(
  trackId: string,
  error: unknown,
  context: MediaRevisionContext,
) {
  await db
    .update(LessonAudioTrack)
    .set({ status: "failed", error: errorDetails(error, 1000) })
    .where(
      and(
        eq(LessonAudioTrack.id, trackId),
        eq(LessonAudioTrack.lessonId, context.lessonId),
        lessonRevisionMatches(context),
      ),
    )
    .catch((updateError) =>
      logger.error("jobs.audio_track_failure_update_failed", updateError, {
        ...context,
        trackId,
      }),
    );
}

/**
 * Encode one uploaded MP3 into an audio-only HLS rendition. Ready tracks with
 * an existing playlist are reused, which is what makes adding a second or
 * third language cheap: video segments are never touched and unchanged audio
 * is not encoded again.
 */
async function packageExternalAudioTrack(
  track: typeof LessonAudioTrack.$inferSelect,
  options: {
    keyPrefix: string;
    outputDir: string;
    workDir: string;
    videoDurationSec: number | null;
    context: MediaRevisionContext;
    log: (msg: string, extra?: Record<string, unknown>) => void;
  },
): Promise<MasterAudioTrack | null> {
  const { keyPrefix, outputDir, workDir, videoDurationSec, context, log } =
    options;
  const language = track.language.toLowerCase();
  const masterTrack: MasterAudioTrack = {
    id: track.id,
    language,
    name: languageDisplayName(language),
  };
  const playlistKey = `${keyPrefix}/audio/${track.id}/index.m3u8`;

  try {
    if (track.status === "ready" && (await objectExists(playlistKey))) {
      return masterTrack;
    }

    const [processing] = await db
      .update(LessonAudioTrack)
      .set({ status: "processing", error: null })
      .where(
        and(
          eq(LessonAudioTrack.id, track.id),
          eq(LessonAudioTrack.lessonId, context.lessonId),
          lessonRevisionMatches(context),
        ),
      )
      .returning({ id: LessonAudioTrack.id });
    if (!processing) {
      log("audio track packaging skipped for a superseded revision", {
        ...context,
        trackId: track.id,
        language,
      });
      return null;
    }

    const inputPath = path.join(workDir, `audio-source-${track.id}.mp3`);
    await downloadObjectToFile(track.sourceKey, inputPath);
    const audioInfo = await probeAudio(inputPath);

    if (!isDurationCompatible(videoDurationSec, audioInfo.durationSec)) {
      throw new Error(
        `Audio duration ${audioInfo.durationSec ?? "unknown"}s does not match video duration ${videoDurationSec ?? "unknown"}s`,
      );
    }

    await encodeAudioRendition(
      inputPath,
      path.join(outputDir, "audio", track.id),
    );
    const [ready] = await db
      .update(LessonAudioTrack)
      .set({
        status: "ready",
        error: null,
        ...(audioInfo.durationSec
          ? { durationSec: audioInfo.durationSec }
          : {}),
      })
      .where(
        and(
          eq(LessonAudioTrack.id, track.id),
          eq(LessonAudioTrack.lessonId, context.lessonId),
          lessonRevisionMatches(context),
        ),
      )
      .returning({ id: LessonAudioTrack.id });
    if (!ready) {
      log("audio track completion skipped for a superseded revision", {
        ...context,
        trackId: track.id,
        language,
      });
      return null;
    }
    log("audio track packaged", {
      ...context,
      trackId: track.id,
      language,
    });
    return masterTrack;
  } catch (error) {
    log("audio track packaging failed", {
      ...context,
      trackId: track.id,
      language,
      error: errorMessage(error),
    });
    await markTrackFailed(track.id, error, context);
    return null;
  }
}

async function packageOriginalAudio(options: {
  keyPrefix: string;
  outputDir: string;
  sourcePath: string | null;
  hasAudio: boolean | null;
  log: (msg: string, extra?: Record<string, unknown>) => void;
  context: { lessonId: string; videoVersion: string };
}): Promise<MasterAudioTrack | null> {
  const { keyPrefix, outputDir, sourcePath, hasAudio, log, context } = options;
  const playlistKey = `${keyPrefix}/audio/${SOURCE_AUDIO_TRACK_ID}/index.m3u8`;
  if (await objectExists(playlistKey)) {
    return {
      id: SOURCE_AUDIO_TRACK_ID,
      language: SOURCE_AUDIO_LANGUAGE,
      name: languageDisplayName(SOURCE_AUDIO_LANGUAGE),
    };
  }

  if (!sourcePath || hasAudio !== true) {
    log("original audio is not available in the source video", context);
    return null;
  }

  await encodeAudioRendition(
    sourcePath,
    path.join(outputDir, "audio", SOURCE_AUDIO_TRACK_ID),
  );
  log("original Russian audio packaged", context);
  return {
    id: SOURCE_AUDIO_TRACK_ID,
    language: SOURCE_AUDIO_LANGUAGE,
    name: languageDisplayName(SOURCE_AUDIO_LANGUAGE),
  };
}

async function transcodeLessonVideoAttempt(
  lessonId: string,
  videoVersion: string,
  log: (msg: string, extra?: Record<string, unknown>) => void,
  expectedMediaRevision?: number,
): Promise<void> {
  const lesson = await db.query.Lesson.findFirst({
    where: eq(Lesson.id, lessonId),
  });

  if (!lesson?.videoSourceKey || lesson.videoVersion !== videoVersion) {
    log("lesson missing, has no source video, or was superseded", {
      lessonId,
      videoVersion,
    });
    return;
  }

  const sourceKey = lesson.videoSourceKey;
  const mediaRevision = expectedMediaRevision ?? lesson.mediaRevision;
  if (lesson.mediaRevision !== mediaRevision) {
    log("media package revision was superseded before transcode", {
      lessonId,
      videoVersion,
      mediaRevision,
      currentMediaRevision: lesson.mediaRevision,
    });
    return;
  }
  if (lesson.videoStatus === "ready") {
    log("lesson video is already ready", { lessonId, videoVersion });
    return;
  }

  await db
    .update(Lesson)
    .set({ videoStatus: "processing", videoError: null })
    .where(
      and(
        eq(Lesson.id, lessonId),
        eq(Lesson.videoVersion, videoVersion),
        eq(Lesson.mediaRevision, mediaRevision),
        ne(Lesson.videoStatus, "ready"),
      ),
    );

  const workDir = path.join(
    tmpdir(),
    `transcode-${lessonId}-${videoVersion}-${randomUUID()}`,
  );
  const sourcePath = path.join(workDir, "source-video");
  const hlsDir = path.join(workDir, "hls");
  const keyPrefix = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/hls/${videoVersion}`;
  const masterKey = `${keyPrefix}/master-r${mediaRevision}.m3u8`;
  let fullVideoRebuild = !lesson.hlsKey?.startsWith(`${keyPrefix}/`);
  let sourceDownloaded = false;
  let sourceInfo: ProbeResult | null = null;

  const fail = async (error: unknown) => {
    logger.error("jobs.transcode_failed", error, {
      lessonId,
      videoVersion,
    });
    await deleteRunArtifacts(hlsDir, keyPrefix, {
      lessonId,
      videoVersion,
      mediaRevision,
    });
    const [failedLesson] = await db
      .update(Lesson)
      .set({ videoStatus: "failed", videoError: errorDetails(error) })
      .where(
        and(
          eq(Lesson.id, lessonId),
          eq(Lesson.videoVersion, videoVersion),
          eq(Lesson.mediaRevision, mediaRevision),
          ne(Lesson.videoStatus, "ready"),
        ),
      )
      .returning({ id: Lesson.id });

    if (failedLesson) {
      await db
        .update(LessonAudioTrack)
        .set({ status: "failed", error: errorDetails(error, 1000) })
        .where(
          and(
            eq(LessonAudioTrack.lessonId, lessonId),
            eq(LessonAudioTrack.status, "processing"),
            lessonRevisionMatches({ lessonId, videoVersion, mediaRevision }),
          ),
        )
        .catch((updateError) =>
          logger.error("jobs.audio_tracks_failure_update_failed", updateError, {
            lessonId,
            videoVersion,
          }),
        );
    }
  };

  const downloadSource = async () => {
    if (sourceDownloaded) return;
    log("downloading source", { key: sourceKey });
    await downloadObjectToFile(sourceKey, sourcePath);
    sourceDownloaded = true;
    const sourceStat = await stat(sourcePath);
    log("source downloaded", { bytes: sourceStat.size });
  };

  const probeSource = async (): Promise<ProbeResult> => {
    await downloadSource();
    if (sourceInfo) return sourceInfo;
    const info = await probe(sourcePath);
    log("probed", { ...info });
    return info;
  };

  try {
    await mkdir(hlsDir, { recursive: true });

    let videoMasterText: string | null = null;
    try {
      const existingVideoMaster = await getObjectText(
        `${keyPrefix}/video/video-master.m3u8`,
      );
      if (await videoRenditionsExist(existingVideoMaster, keyPrefix)) {
        videoMasterText = existingVideoMaster;
        fullVideoRebuild = false;
      } else {
        log("video renditions are incomplete; falling back to full rebuild", {
          lessonId,
          videoVersion,
        });
        fullVideoRebuild = true;
      }
    } catch (error) {
      if (!fullVideoRebuild) {
        log("video renditions are not reusable; falling back to full rebuild", {
          lessonId,
          videoVersion,
          error: errorMessage(error),
        });
      }
      fullVideoRebuild = true;
    }

    if (fullVideoRebuild) {
      sourceInfo = await probeSource();
      const renditions = pickRenditions(sourceInfo.height);
      log("video ffmpeg started", {
        renditions: renditions.map((r) => r.height),
      });
      await encodeVideoRenditions(
        sourcePath,
        path.join(hlsDir, "video"),
        renditions,
      );
      log("video ffmpeg finished");
      videoMasterText = await readFile(
        path.join(hlsDir, "video", "video-master.m3u8"),
        "utf8",
      );
    }

    if (!videoMasterText) {
      throw new Error("Video master playlist metadata is unavailable");
    }

    // Videos are uploaded without sound, so Russian arrives as a regular
    // uploaded MP3 like every other language. Extracting the audio embedded
    // in the video only remains for legacy videos that still carry it — and
    // is skipped once an uploaded Russian track is packaged successfully, so
    // the master playlist never offers Russian twice.
    const externalTracks = await loadExternalAudioTracks(lessonId);
    if (lesson.durationSec === null && !sourceInfo) {
      sourceInfo = await probeSource();
    }
    const videoDurationSec = sourceInfo?.durationSec ?? lesson.durationSec;

    const packagedExternalTracks: MasterAudioTrack[] = [];
    for (const track of externalTracks) {
      const packaged = await packageExternalAudioTrack(track, {
        keyPrefix,
        outputDir: hlsDir,
        workDir,
        videoDurationSec,
        context: { lessonId, videoVersion, mediaRevision },
        log,
      });
      if (packaged) packagedExternalTracks.push(packaged);
    }

    const hasPackagedRussianTrack = packagedExternalTracks.some(
      (track) => baseLanguage(track.language) === SOURCE_AUDIO_LANGUAGE,
    );
    let originalAudio: MasterAudioTrack | null = null;
    if (!hasPackagedRussianTrack) {
      if (!sourceDownloaded) {
        const originalExists = await objectExists(
          `${keyPrefix}/audio/${SOURCE_AUDIO_TRACK_ID}/index.m3u8`,
        );
        if (!originalExists) {
          sourceInfo = await probeSource();
        }
      }

      originalAudio = await packageOriginalAudio({
        keyPrefix,
        outputDir: hlsDir,
        sourcePath: sourceDownloaded ? sourcePath : null,
        hasAudio: sourceInfo?.hasAudio ?? null,
        log,
        context: { lessonId, videoVersion },
      });
    }

    const audioTracks = [
      ...(originalAudio ? [originalAudio] : []),
      ...packagedExternalTracks,
    ];
    const masterPlaylist = buildMasterPlaylist(videoMasterText, audioTracks);
    await writeFile(path.join(hlsDir, "master.m3u8"), masterPlaylist, "utf8");

    const publishMaster = async (masterFiles: LocalFile[]) => {
      const revisionedMasterFiles = masterFiles.map((file) => ({
        ...file,
        key:
          file.key === "master.m3u8"
            ? `master-r${mediaRevision}.m3u8`
            : file.key,
      }));
      await uploadFiles(revisionedMasterFiles, keyPrefix);
      const [ready] = await db
        .update(Lesson)
        .set({
          videoStatus: "ready",
          videoError: null,
          hlsKey: masterKey,
          ...(videoDurationSec ? { durationSec: videoDurationSec } : {}),
        })
        .where(
          and(
            eq(Lesson.id, lessonId),
            eq(Lesson.videoVersion, videoVersion),
            eq(Lesson.mediaRevision, mediaRevision),
          ),
        )
        .returning({ id: Lesson.id });
      return Boolean(ready);
    };

    const masterUploaded = await uploadHlsDirectory(
      hlsDir,
      keyPrefix,
      publishMaster,
    );
    if (!masterUploaded) {
      log("media package finished for a superseded revision", {
        lessonId,
        videoVersion,
        mediaRevision,
      });
      // Keep the uploaded video renditions: when only the media revision
      // moved (for example an audio track was added during the first encode),
      // the next pass can reuse them instead of encoding the video again.
      // Old versions are versioned objects and are cleaned up with the rest
      // of the lesson media lifecycle, not opportunistically here.
      return;
    }

    log("lesson media package ready", {
      lessonId,
      videoVersion,
      fullVideoRebuild,
      audioLanguages: audioTracks.map((track) => track.language),
    });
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

/**
 * The actual pipeline, separated from the Trigger.dev wrapper so the inline
 * fallback (`@thestariva/jobs` without a secret key) can run the same code.
 * Attempts for the same uploaded video are serialized with a session-level
 * advisory lock: retries and newer media revisions may overlap in time, and
 * their cleanup must never delete objects another attempt is uploading.
 */
export async function transcodeLessonVideo(
  lessonId: string,
  videoVersion: string,
  log: (msg: string, extra?: Record<string, unknown>) => void = (msg, extra) =>
    logger.info("jobs.transcode", { message: msg, ...extra }),
  expectedMediaRevision?: number,
): Promise<void> {
  await withAdvisoryLock(
    `transcode-video:${lessonId}:${videoVersion}`,
    () =>
      transcodeLessonVideoAttempt(
        lessonId,
        videoVersion,
        log,
        expectedMediaRevision,
      ),
    env.POSTGRES_URL_NON_POOLING,
  );
}
