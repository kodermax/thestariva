import { relations, sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";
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
  Record<"fr" | "es", LessonTranslation>
>;

export const lessonTranslationSchema = z.object({
  title: z.string().max(256).optional(),
  description: z.string().max(10000).optional(),
});

export const lessonTranslationsSchema = z.object({
  fr: lessonTranslationSchema.optional(),
  es: lessonTranslationSchema.optional(),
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
  /** Storage key of the uploaded source video (deleted after transcode). */
  videoSourceKey: t.varchar({ length: 512 }),
  /** Multipart upload id of the active/most recent source upload. */
  videoUploadId: t.text(),
  /** Version identifying one uploaded source and its derived HLS output. */
  videoVersion: t.uuid(),
  /** Storage key of the HLS master playlist (`master.m3u8`). */
  hlsKey: t.varchar({ length: 512 }),
  durationSec: t.integer(),
  fileSizeBytes: t.bigint({ mode: "number" }),
  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp({ mode: "date", withTimezone: true })
    .$onUpdateFn(() => sql`now()`),
}));

export const lessonRelations = relations(Lesson, ({ one }) => ({
  masterclass: one(Masterclass, {
    fields: [Lesson.masterclassId],
    references: [Masterclass.id],
  }),
}));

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
  videoSourceKey: true,
  videoUploadId: true,
  videoVersion: true,
  hlsKey: true,
  durationSec: true,
  fileSizeBytes: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateLessonSchema = CreateLessonSchema.partial().omit({
  masterclassId: true,
});
