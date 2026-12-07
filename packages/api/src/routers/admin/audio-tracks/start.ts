import { randomUUID } from "node:crypto";

import {
  eq,
  isUniqueViolation,
  Lesson,
  LessonAudioTrack,
} from "@thestariva/db";
import { createPresignedUrl } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { normalizeAudioLanguage } from "./shared";

const MAX_AUDIO_SIZE_BYTES = 300 * 1024 * 1024;
const MP3_CONTENT_TYPES = ["audio/mpeg", "audio/mp3"] as const;
const languageSchema = z
  .string()
  .trim()
  .min(2)
  .max(32)
  .regex(
    /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i,
    "Use a language code such as en, fr, es or pt-br",
  )
  .transform(normalizeAudioLanguage);

/**
 * Start a direct-to-R2 upload of one alternative-language MP3. MP3s are small
 * compared with lesson videos, so a single presigned PUT is enough — no
 * multipart session is needed.
 *
 * @example client.admin.audioTracks.start({ lessonId, language: "en", contentType: "audio/mpeg", fileSizeBytes })
 */
export const start = adminProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    BAD_REQUEST: { message: "Нужен MP3-файл и язык, отличный от русского" },
    CONFLICT: { message: "Дорожка с таким языком уже добавлена" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      language: languageSchema,
      contentType: z.string().max(128),
      fileSizeBytes: z.number().int().positive().max(MAX_AUDIO_SIZE_BYTES),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (!MP3_CONTENT_TYPES.includes(input.contentType as never)) {
      throw errors.BAD_REQUEST();
    }
    if (input.language.split("-")[0] === "ru") throw errors.BAD_REQUEST();

    const [lesson] = await context.db
      .select({
        id: Lesson.id,
        masterclassId: Lesson.masterclassId,
      })
      .from(Lesson)
      .where(eq(Lesson.id, input.lessonId));
    if (!lesson) throw errors.NOT_FOUND();

    const trackId = randomUUID();
    const sourceKey = `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/audio-source/${trackId}.mp3`;
    const uploadUrl = await createPresignedUrl(sourceKey, {
      contentType: input.contentType,
    });

    try {
      const [track] = await context.db
        .insert(LessonAudioTrack)
        .values({
          id: trackId,
          lessonId: lesson.id,
          language: input.language,
          sourceKey,
          status: "uploading",
        })
        .returning();

      if (!track) throw new Error("Audio track insert returned no row");
      return { track, uploadUrl };
    } catch (error) {
      if (
        isUniqueViolation(error, "lesson_audio_tracks_lesson_language_unique")
      ) {
        throw errors.CONFLICT();
      }
      throw error;
    }
  });
