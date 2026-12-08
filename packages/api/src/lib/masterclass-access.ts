import {
  and,
  type Database,
  eq,
  Lesson,
  Masterclass,
  MasterclassEnrollment,
} from "@thestariva/db";

export function isMasterclassReleased(
  masterclass: { releaseAt: Date | null },
  now = new Date(),
) {
  return !masterclass.releaseAt || masterclass.releaseAt <= now;
}

export interface LessonAccess {
  lesson: typeof Lesson.$inferSelect;
  masterclass: typeof Masterclass.$inferSelect;
  enrollment: typeof MasterclassEnrollment.$inferSelect | null;
  isReleased: boolean;
  canWatch: boolean;
  hasFullAccess: boolean;
}

/**
 * Resolves one lesson with its masterclass and the caller's enrollment in a
 * single query, then applies the central access rule:
 * full access = enrolled student or free masterclass; individual lessons can
 * additionally be marked as free previews.
 */
export async function getLessonAccess(
  db: Database,
  userId: string,
  lessonId: string,
): Promise<LessonAccess | null> {
  const [row] = await db
    .select({
      lesson: Lesson,
      masterclass: Masterclass,
      enrollment: MasterclassEnrollment,
    })
    .from(Lesson)
    .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
    .leftJoin(
      MasterclassEnrollment,
      and(
        eq(MasterclassEnrollment.masterclassId, Masterclass.id),
        eq(MasterclassEnrollment.userId, userId),
      ),
    )
    .where(eq(Lesson.id, lessonId))
    .limit(1);

  if (!row) return null;

  const enrollment = row.enrollment?.id ? row.enrollment : null;
  const isReleased = isMasterclassReleased(row.masterclass);
  const hasFullAccess = row.masterclass.priceCents === 0 || enrollment !== null;
  const canWatch =
    row.masterclass.status === "published" &&
    isReleased &&
    (hasFullAccess || row.lesson.free);

  return {
    lesson: row.lesson,
    masterclass: row.masterclass,
    enrollment,
    isReleased,
    canWatch,
    hasFullAccess,
  };
}

interface NextLessonCandidate {
  id: string;
  videoStatus: string;
  videoVersion: string | null;
  hlsKey: string | null;
  legacyVideoKey: string | null;
}

interface NextLessonProgress {
  completedAt: Date | null;
  lastWatchedAt: Date | null;
}

/**
 * Picks where "continue" should lead: the unfinished watchable lesson the
 * student watched most recently, wherever it sits in the curriculum; without
 * any saved viewing, the first unfinished watchable lesson in order. Shared
 * by `catalog` and `bySlug` so `nextLessonId` and `resumePositionSec` always
 * describe the same lesson.
 */
export function pickNextLesson<T extends NextLessonCandidate>(
  lessons: T[],
  progressByLesson: ReadonlyMap<string, NextLessonProgress>,
  isReleased: boolean,
): T | null {
  if (!isReleased) return null;
  const candidates = lessons.filter(
    (lesson) =>
      !progressByLesson.get(lesson.id)?.completedAt &&
      (Boolean(lesson.hlsKey && lesson.videoVersion) ||
        Boolean(lesson.legacyVideoKey)),
  );
  let latest: { lesson: T; watchedAt: Date } | null = null;
  for (const lesson of candidates) {
    const watchedAt = progressByLesson.get(lesson.id)?.lastWatchedAt;
    if (watchedAt && (!latest || watchedAt > latest.watchedAt)) {
      latest = { lesson, watchedAt };
    }
  }
  return latest?.lesson ?? candidates[0] ?? null;
}
