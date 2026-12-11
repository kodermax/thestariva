import { relations, sql } from "drizzle-orm";
import { pgEnum, pgTable, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

import { Masterclass } from "./masterclass";

/**
 * Translatable text of a lesson in one non-default locale; missing fields
 * fall back to the English base columns.
 */
export interface LessonTranslation {
  title?: string;
  description?: string;
}

/** Per-locale translations — same keys as the app's non-default locales. */
export type LessonTranslations = Partial<
  Record<"fr" | "es" | "ru" | "de", LessonTranslation>
>;

export const lessonTranslationSchema = z.object({
  title: z.string().max(256).optional(),
  description: z.string().max(10000).optional(),
});

export const lessonTranslationsSchema = z.object({
  fr: lessonTranslationSchema.optional(),
  es: lessonTranslationSchema.optional(),
  ru: lessonTranslationSchema.optional(),
  de: lessonTranslationSchema.optional(),
});

/**
 * Lifecycle of a lesson video:
 *   none → uploading → processing → ready
 *                              ↘ failed
 * `none` — no file yet; `uploading` — multipart upload in progress;
 * `processing` — source uploaded, HLS transcode queued/running;
 * `ready` — HLS playlist available at `hlsKey`.
 */
export const lessonVideoStatus = pgEnum("lesson_video_status", [
  "none",
  "uploading",
  "processing",
  "ready",
  "failed",
]);

/**
 * Lifecycle of an uploaded alternative-language MP3:
 *   uploading → processing → ready
 *                     ↘ failed
 * `processing` means the source MP3 is in storage and the HLS audio
 * rendition is queued/running; `ready` means it is referenced by the master
 * playlist.
 */
export const lessonAudioTrackStatus = pgEnum("lesson_audio_track_status", [
  "uploading",
  "processing",
  "ready",
  "failed",
]);

export const Lesson = pgTable("lessons", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  masterclassId: t
    .uuid()
    .notNull()
    .references(() => Masterclass.id, { onDelete: "cascade" }),
  title: t.varchar({ length: 256 }).notNull(),
  description: t.text().notNull().default(""),
  sortOrder: t.integer().notNull().default(0),
  /** Free preview lessons can be watched without buying the masterclass. */
  free: t.boolean().notNull().default(false),
  videoStatus: lessonVideoStatus().notNull().default("none"),
  /** Last HLS packaging failure, cleared when a new attempt starts. */
  videoError: t.text(),
  /**
   * Key of an mp4 still hosted on the legacy CDN, pending migration into
   * object storage and the HLS pipeline above.
   */
  legacyVideoKey: t.varchar({ length: 512 }),
  translations: t
    .jsonb()
    .$type<LessonTranslations>()
    .notNull()
    .default(sql`'{}'::jsonb`),
  /** Storage key of the uploaded source video. Kept for future media rebuilds. */
  videoSourceKey: t.varchar({ length: 512 }),
  /** Multipart upload id of the active/most recent source upload. */
  videoUploadId: t.text(),
  /** Version identifying one uploaded source and its derived HLS output. */
  videoVersion: t.uuid(),
  /**
   * Revision of everything that affects the media package (source video or
   * alternate audio tracks). Transcodes only publish results when this value
   * is unchanged, so a newer edit is never overwritten by an older worker.
   */
  mediaRevision: t.integer().notNull().default(0),
  /** Storage key of the HLS master playlist (`master.m3u8`). */
  hlsKey: t.varchar({ length: 512 }),
  durationSec: t.integer(),
  fileSizeBytes: t.bigint({ mode: "number" }),
  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp({ mode: "date", withTimezone: true })
    .$onUpdateFn(() => sql`now()`),
}));

/** Lifecycle of a sidecar subtitle file for one language/video version. */
export const lessonSubtitleTrackStatus = pgEnum(
  "lesson_subtitle_track_status",
  ["uploading", "processing", "ready", "failed"],
);

/**
 * One uploaded MP3 voice-over track for a lesson. The original Russian track
 * is extracted from the source video and is not represented here.
 */
export const LessonAudioTrack = pgTable(
  "lesson_audio_tracks",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    lessonId: t
      .uuid()
      .notNull()
      .references(() => Lesson.id, { onDelete: "cascade" }),
    /** BCP-47-ish language tag normalized to lowercase, e.g. `en` or `pt-br`. */
    language: t.varchar({ length: 32 }).notNull(),
    /** Storage key of the uploaded MP3 source. Kept so audio can be re-encoded. */
    sourceKey: t.varchar({ length: 512 }).notNull(),
    status: lessonAudioTrackStatus().notNull().default("uploading"),
    durationSec: t.integer(),
    error: t.text(),
    sortOrder: t.integer().notNull().default(0),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .$onUpdateFn(() => sql`now()`),
  }),
  (t) => [
    uniqueIndex("lesson_audio_tracks_lesson_language_unique").on(
      t.lessonId,
      t.language,
    ),
  ],
);

/**
 * One subtitle file for a lesson language. Files are served as normalized
 * sidecar WebVTT and do not participate in the HLS media package revision.
 */
export const LessonSubtitleTrack = pgTable(
  "lesson_subtitle_tracks",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    lessonId: t
      .uuid()
      .notNull()
      .references(() => Lesson.id, { onDelete: "cascade" }),
    language: t.varchar({ length: 32 }).notNull(),
    sourceKey: t.varchar({ length: 512 }).notNull(),
    vttKey: t.varchar({ length: 512 }),
    videoVersion: t.uuid().notNull(),
    status: lessonSubtitleTrackStatus().notNull().default("uploading"),
    error: t.text(),
    sortOrder: t.integer().notNull().default(0),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .$onUpdateFn(() => sql`now()`),
  }),
  (t) => [
    uniqueIndex("lesson_subtitle_tracks_lesson_language_version_unique").on(
      t.lessonId,
      t.language,
      t.videoVersion,
    ),
  ],
);

export const lessonRelations = relations(Lesson, ({ one, many }) => ({
  masterclass: one(Masterclass, {
    fields: [Lesson.masterclassId],
    references: [Masterclass.id],
  }),
  audioTracks: many(LessonAudioTrack),
  subtitleTracks: many(LessonSubtitleTrack),
}));

export const lessonAudioTrackRelations = relations(
  LessonAudioTrack,
  ({ one }) => ({
    lesson: one(Lesson, {
      fields: [LessonAudioTrack.lessonId],
      references: [Lesson.id],
    }),
  }),
);

export const lessonSubtitleTrackRelations = relations(
  LessonSubtitleTrack,
  ({ one }) => ({
    lesson: one(Lesson, {
      fields: [LessonSubtitleTrack.lessonId],
      references: [Lesson.id],
    }),
  }),
);

export const masterclassRelations = relations(Masterclass, ({ many }) => ({
  lessons: many(Lesson),
}));

export const CreateLessonSchema = createInsertSchema(Lesson, {
  title: z.string().min(1).max(256),
  description: z.string().max(10000).optional(),
  masterclassId: z.uuid(),
  translations: lessonTranslationsSchema.optional(),
}).omit({
  id: true,
  videoStatus: true,
  videoError: true,
  videoSourceKey: true,
  videoUploadId: true,
  videoVersion: true,
  mediaRevision: true,
  hlsKey: true,
  durationSec: true,
  fileSizeBytes: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateLessonSchema = CreateLessonSchema.partial().omit({
  masterclassId: true,
});
