import { randomUUID } from "node:crypto";

import {
  eq,
  isUniqueViolation,
  Lesson,
  LessonSubtitleTrack,
} from "@thestariva/db";
import { createPresignedUrl } from "@thestariva/storage";
import { z } from "zod";

import { LEGACY_SUBTITLES_VIDEO_VERSION } from "../../../lib/subtitles";
import { adminProcedure } from "../../../orpc";
import { MAX_SUBTITLE_SIZE_BYTES, normalizeSubtitleLanguage } from "./shared";

const languageSchema = z
  .string()
  .trim()
  .min(2)
  .max(32)
  .regex(/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i)
  .transform(normalizeSubtitleLanguage);

/**
 * Start a direct upload of one subtitle file. SRT files are normalized to
 * WebVTT by `complete`; playback never rebuilds the video/HLS package.
 *
 * @example client.admin.subtitleTracks.start({ lessonId, expectedVideoVersion, language: "en", format: "srt", contentType: "text/plain", fileSizeBytes })
 */
export const start = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден или видео ещё не загружено" },
    CONFLICT: {
      message: "Субтитры уже добавлены или версия видео изменилась",
    },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      expectedVideoVersion: z.uuid(),
      language: languageSchema,
      format: z.enum(["srt", "vtt"]),
      contentType: z.string().max(128),
      fileSizeBytes: z.number().int().positive().max(MAX_SUBTITLE_SIZE_BYTES),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const [lesson] = await context.db
      .select({
        id: Lesson.id,
        masterclassId: Lesson.masterclassId,
        videoVersion: Lesson.videoVersion,
        legacyVideoKey: Lesson.legacyVideoKey,
      })
      .from(Lesson)
      .where(eq(Lesson.id, input.lessonId));
    if (!lesson || (!lesson.videoVersion && !lesson.legacyVideoKey)) {
      throw errors.NOT_FOUND();
    }
    const subtitleVideoVersion =
      lesson.videoVersion ?? LEGACY_SUBTITLES_VIDEO_VERSION;
    if (subtitleVideoVersion !== input.expectedVideoVersion) {
      throw errors.CONFLICT();
    }

    const trackId = randomUUID();
    const baseKey = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/subtitles/${trackId}`;
    const sourceKey = `${baseKey}-source.${input.format}`;
    const vttKey = `${baseKey}.vtt`;
    const uploadUrl = await createPresignedUrl(sourceKey, {
      contentType: input.contentType || "text/plain",
    });

    try {
      const [track] = await context.db
        .insert(LessonSubtitleTrack)
        .values({
          id: trackId,
          lessonId: lesson.id,
          language: input.language,
          sourceKey,
          vttKey,
          videoVersion: subtitleVideoVersion,
          status: "uploading",
        })
        .returning();
      if (!track) throw new Error("Subtitle track insert returned no row");
      return { track, uploadUrl };
    } catch (error) {
      if (
        isUniqueViolation(
          error,
          "lesson_subtitle_tracks_lesson_language_version_unique",
        )
      ) {
        throw errors.CONFLICT();
      }
      throw error;
    }
  });
