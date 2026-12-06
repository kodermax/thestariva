import { sql } from "drizzle-orm";
import { pgEnum, pgTable, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

import { user } from "../auth/user";
import { ActivationCode } from "./boosty";
import { Lesson } from "./lesson";
import { Masterclass } from "./masterclass";

/** How a student got access to a masterclass. */
export const enrollmentSource = pgEnum("enrollment_source", [
  "free",
  "activation",
  "admin",
]);

/**
 * One student's access to one masterclass. Free masterclasses create a row
 * lazily when the student starts watching; paid ones are created by redeeming
 * an activation code (or manually by an admin in a future flow).
 */
export const MasterclassEnrollment = pgTable(
  "masterclass_enrollments",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    masterclassId: t
      .uuid()
      .notNull()
      .references(() => Masterclass.id, { onDelete: "cascade" }),
    source: enrollmentSource().notNull(),
    activationCodeId: t.uuid().references(() => ActivationCode.id, {
      onDelete: "set null",
    }),
    lastViewedAt: t.timestamp({ mode: "date", withTimezone: true }),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .$onUpdateFn(() => sql`now()`),
  }),
  (t) => [
    uniqueIndex("masterclass_enrollments_user_masterclass_unique").on(
      t.userId,
      t.masterclassId,
    ),
    uniqueIndex("masterclass_enrollments_activation_code_unique").on(
      t.activationCodeId,
    ),
  ],
);

/**
 * Playback position/completion of one lesson for one student. The row is
 * upserted by `masterclass.updateProgress`; `completedAt` never moves backwards,
 * while the position follows the latest playback location so students can rewind.
 */
export const LessonProgress = pgTable(
  "lesson_progress",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonId: t
      .uuid()
      .notNull()
      .references(() => Lesson.id, { onDelete: "cascade" }),
    positionSec: t.integer().notNull().default(0),
    completedAt: t.timestamp({ mode: "date", withTimezone: true }),
    lastWatchedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .$onUpdateFn(() => sql`now()`),
  }),
  (t) => [
    uniqueIndex("lesson_progress_user_lesson_unique").on(t.userId, t.lessonId),
  ],
);

export const CreateMasterclassEnrollmentSchema = createInsertSchema(
  MasterclassEnrollment,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const CreateLessonProgressSchema = createInsertSchema(
  LessonProgress,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
