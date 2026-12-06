import {
  and,
  eq,
  inArray,
  Lesson,
  LessonProgress,
  Masterclass,
  MasterclassEnrollment,
} from "@thestariva/db";

import { isMasterclassReleased } from "../../lib/masterclass-access";
import { protectedProcedure } from "../../orpc";

function compareNullableDates(a: Date | null, b: Date | null) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return b.getTime() - a.getTime();
}

/**
 * Student-facing catalog: every published masterclass plus the caller's
 * ownership and progress. One roundtrip, no N+1 queries — the dashboard and
 * the library sections are different views over this same result.
 *
 * @example client.masterclass.catalog()
 */
export const catalog = protectedProcedure.handler(async ({ context }) => {
  const userId = context.session.user.id;
  const masterclasses = await context.db
    .select()
    .from(Masterclass)
    .where(eq(Masterclass.status, "published"));

  if (masterclasses.length === 0) return [];

  const masterclassIds = masterclasses.map((masterclass) => masterclass.id);
  const [lessons, enrollments, progressRows] = await Promise.all([
    context.db
      .select()
      .from(Lesson)
      .where(inArray(Lesson.masterclassId, masterclassIds)),
    context.db
      .select()
      .from(MasterclassEnrollment)
      .where(
        and(
          eq(MasterclassEnrollment.userId, userId),
          inArray(MasterclassEnrollment.masterclassId, masterclassIds),
        ),
      ),
    context.db
      .select()
      .from(LessonProgress)
      .where(eq(LessonProgress.userId, userId)),
  ]);

  const enrollmentByMasterclass = new Map(
    enrollments.map((enrollment) => [enrollment.masterclassId, enrollment]),
  );
  const progressByLesson = new Map(
    progressRows.map((progress) => [progress.lessonId, progress]),
  );
  const lessonsByMasterclass = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const existing = lessonsByMasterclass.get(lesson.masterclassId) ?? [];
    existing.push(lesson);
    lessonsByMasterclass.set(lesson.masterclassId, existing);
  }

  return masterclasses
    .map((masterclass) => {
      const masterclassLessons = [
        ...(lessonsByMasterclass.get(masterclass.id) ?? []),
      ].sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      );
      const enrollment = enrollmentByMasterclass.get(masterclass.id) ?? null;
      const lessonCount = masterclassLessons.length;
      const completedLessons = masterclassLessons.filter(
        (lesson) => progressByLesson.get(lesson.id)?.completedAt,
      ).length;
      const nextLesson =
        masterclassLessons.find(
          (lesson) =>
            !progressByLesson.get(lesson.id)?.completedAt &&
            isMasterclassReleased(masterclass) &&
            ((lesson.videoStatus === "ready" && Boolean(lesson.hlsKey)) ||
              Boolean(lesson.legacyVideoKey)),
        ) ?? null;
      const nextLessonProgress = nextLesson
        ? progressByLesson.get(nextLesson.id)
        : null;
      const totalDurationSec = masterclassLessons.reduce(
        (total, lesson) => total + (lesson.durationSec ?? 0),
        0,
      );
      const enrolled = enrollment !== null;
      const access = enrolled
        ? ("owned" as const)
        : masterclass.priceCents === 0
          ? ("free" as const)
          : ("locked" as const);

      return {
        id: masterclass.id,
        slug: masterclass.slug,
        title: masterclass.title,
        subtitle: masterclass.subtitle,
        description: masterclass.description,
        coverUrl: masterclass.coverUrl,
        category: masterclass.category,
        level: masterclass.level,
        priceCents: masterclass.priceCents,
        currency: masterclass.currency,
        featured: masterclass.featured,
        sortOrder: masterclass.sortOrder,
        releaseAt: masterclass.releaseAt,
        isReleased: isMasterclassReleased(masterclass),
        boostyUrl: masterclass.boostyUrl,
        access,
        enrolled,
        enrollmentSource: enrollment?.source ?? null,
        lessonsCount: lessonCount,
        freeLessonsCount: masterclassLessons.filter((lesson) => lesson.free)
          .length,
        totalDurationSec,
        progress: {
          completedLessons,
          totalLessons: lessonCount,
          percent:
            lessonCount === 0
              ? 0
              : Math.round((completedLessons / lessonCount) * 100),
          nextLessonId: nextLesson?.id ?? null,
          nextLessonTitle: nextLesson?.title ?? null,
          resumePositionSec: nextLessonProgress?.positionSec ?? 0,
          lastViewedAt: enrollment?.lastViewedAt ?? null,
        },
      };
    })
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.sortOrder - b.sortOrder ||
        compareNullableDates(a.releaseAt, b.releaseAt) ||
        a.title.localeCompare(b.title),
    );
});
