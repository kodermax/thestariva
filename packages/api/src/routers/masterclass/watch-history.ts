import {
  and,
  desc,
  eq,
  Lesson,
  LessonProgress,
  Masterclass,
} from "@thestariva/db";

import { protectedProcedure } from "../../orpc";

/**
 * The student's most recently watched lessons across all published
 * masterclasses, newest first — the "continue watching" shelf of the
 * dashboard. Rows come from `lesson_progress`, so a lesson appears here as
 * soon as the first position report lands.
 *
 * @example client.masterclass.watchHistory()
 */
export const watchHistory = protectedProcedure.handler(async ({ context }) => {
  const userId = context.session.user.id;

  const rows = await context.db
    .select({
      lessonId: Lesson.id,
      lessonTitle: Lesson.title,
      durationSec: Lesson.durationSec,
      positionSec: LessonProgress.positionSec,
      completedAt: LessonProgress.completedAt,
      lastWatchedAt: LessonProgress.lastWatchedAt,
      slug: Masterclass.slug,
      masterclassTitle: Masterclass.title,
      coverUrl: Masterclass.coverUrl,
    })
    .from(LessonProgress)
    .innerJoin(Lesson, eq(LessonProgress.lessonId, Lesson.id))
    .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
    .where(
      and(
        eq(LessonProgress.userId, userId),
        eq(Masterclass.status, "published"),
      ),
    )
    .orderBy(desc(LessonProgress.lastWatchedAt))
    .limit(12);

  return rows.map((row) => {
    const percent = row.durationSec
      ? Math.min(100, Math.round((row.positionSec / row.durationSec) * 100))
      : 0;
    return {
      ...row,
      percent,
      completed: row.completedAt !== null,
    };
  });
});
