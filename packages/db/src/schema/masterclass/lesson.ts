import { relations, sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

import { Masterclass } from "./masterclass";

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
  videoStatus: lessonVideoStatus().notNull().default("none"),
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
