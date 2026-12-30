import "server-only";

import {
  and,
  db,
  eq,
  inArray,
  Lesson,
  LessonProgress,
  Masterclass,
  MasterclassEnrollment,
} from "@thestariva/db";

import type { Locale } from "~/i18n/routing";
import { type CatalogMasterclass, localizeCatalog } from "~/lib/masterclasses";
import { getPublishedMasterclasses } from "~/lib/masterclasses.server";

type MasterclassProgress = {
  totalLessons: number;
  completedLessons: number;
  /** 0-100, derived from completed lessons. */
  percent: number;
  /** Lesson to resume or start next — null when everything is completed. */
  nextLessonId: string | null;
  nextLessonTitle: string | null;
  /** Playback position inside the next lesson, seconds. */
  resumePositionSec: number;
  /** The student has watched at least a bit of this class. */
  started: boolean;
  completed: boolean;
  lastWatchedAt: string | null;
};

export type OwnedMasterclass = CatalogMasterclass & {
  progress: MasterclassProgress;
};

/** The single most relevant thing to resume — the dashboard hero. */
type ContinueWatching = {
  slug: string;
  title: string;
  coverUrl: string | null;
  lessonId: string;
  lessonTitle: string;
  positionSec: number;
  durationSec: number | null;
  percent: number;
};

export type AccountDashboardData = {
  owned: OwnedMasterclass[];
  free: CatalogMasterclass[];
  continueWatching: ContinueWatching | null;
  totals: {
    ownedCount: number;
    completedLessons: number;
    /** Seconds of video across the student's library. */
    libraryDurationSec: number;
  };
};

type TranslationLocale = "fr" | "es" | "ru" | "de";

function localizedLessonTitle(
  lesson: { title: string; translations: unknown },
  locale: Locale,
): string {
  if (locale === "en") return lesson.title;
  const translations = lesson.translations as Partial<
    Record<TranslationLocale, { title?: string }>
  > | null;
  return translations?.[locale as TranslationLocale]?.title ?? lesson.title;
}

/**
 * Account-visible masterclasses for one signed-in user, with per-class
 * progress and the single best "continue watching" candidate. Enrollment
 * and progress rows are request-time private data; the public catalog
 * itself stays cached and is only filtered here.
 */
export async function getAccountDashboardData(
  userId: string,
  locale: Locale,
): Promise<AccountDashboardData> {
  const [enrollments, catalog] = await Promise.all([
    db
      .select({
        masterclassId: MasterclassEnrollment.masterclassId,
        slug: Masterclass.slug,
        releaseAt: Masterclass.releaseAt,
      })
      .from(MasterclassEnrollment)
      .innerJoin(
        Masterclass,
        eq(MasterclassEnrollment.masterclassId, Masterclass.id),
      )
      .where(eq(MasterclassEnrollment.userId, userId)),
    getPublishedMasterclasses(locale),
  ]);

  const localized = localizeCatalog(catalog, locale);
  const ownedSlugs = new Set(enrollments.map(({ slug }) => slug));

  const ownedBase = localized.filter((masterclass) =>
    ownedSlugs.has(masterclass.slug),
  );
  const free = localized.filter(
    (masterclass) =>
      masterclass.priceCents === 0 && !ownedSlugs.has(masterclass.slug),
  );

  if (ownedBase.length === 0) {
    return {
      owned: [],
      free,
      continueWatching: null,
      totals: { ownedCount: 0, completedLessons: 0, libraryDurationSec: 0 },
    };
  }

  const masterclassIds = enrollments.map(({ masterclassId }) => masterclassId);
  const enrollmentBySlug = new Map(
    enrollments.map((enrollment) => [enrollment.slug, enrollment]),
  );

  const lessons = await db
    .select({
      id: Lesson.id,
      masterclassId: Lesson.masterclassId,
      title: Lesson.title,
      translations: Lesson.translations,
      sortOrder: Lesson.sortOrder,
      createdAt: Lesson.createdAt,
      free: Lesson.free,
      durationSec: Lesson.durationSec,
      hlsKey: Lesson.hlsKey,
      videoVersion: Lesson.videoVersion,
      legacyVideoKey: Lesson.legacyVideoKey,
    })
    .from(Lesson)
    .where(inArray(Lesson.masterclassId, masterclassIds));

  const progressRows = lessons.length
    ? await db
        .select()
        .from(LessonProgress)
        .where(
          and(
            eq(LessonProgress.userId, userId),
            inArray(
              LessonProgress.lessonId,
              lessons.map(({ id }) => id),
            ),
          ),
        )
    : [];
  const progressByLesson = new Map(
    progressRows.map((row) => [row.lessonId, row]),
  );

  const lessonsByMasterclass = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const list = lessonsByMasterclass.get(lesson.masterclassId) ?? [];
    list.push(lesson);
    lessonsByMasterclass.set(lesson.masterclassId, list);
  }
  for (const list of lessonsByMasterclass.values()) {
    list.sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }

  let continueWatching: ContinueWatching | null = null;
  let continueWatchedAt: Date | null = null;
  let completedLessonsTotal = 0;

  const owned: OwnedMasterclass[] = ownedBase.map((masterclass) => {
    const enrollment = enrollmentBySlug.get(masterclass.slug);
    const classLessons = enrollment
      ? (lessonsByMasterclass.get(enrollment.masterclassId) ?? [])
      : [];
    const totalLessons = classLessons.length;
    const completedLessons = classLessons.filter(
      (lesson) => progressByLesson.get(lesson.id)?.completedAt,
    ).length;
    completedLessonsTotal += completedLessons;
    const percent =
      totalLessons === 0
        ? 0
        : Math.round((completedLessons / totalLessons) * 100);

    const releaseAt = enrollment?.releaseAt ?? null;
    const isReleased = !releaseAt || releaseAt.getTime() <= Date.now();

    // Same idea as the API's pickNextLesson: prefer the most recently
    // watched unfinished lesson, otherwise the first unfinished one.
    const watchable = classLessons.filter(
      (lesson) =>
        !progressByLesson.get(lesson.id)?.completedAt &&
        ((lesson.hlsKey && lesson.videoVersion) || lesson.legacyVideoKey),
    );
    let nextLesson: (typeof classLessons)[number] | null = null;
    if (isReleased && watchable.length > 0) {
      let latestWatchedAt: Date | null = null;
      for (const lesson of watchable) {
        const watchedAt = progressByLesson.get(lesson.id)?.lastWatchedAt;
        if (watchedAt && (!latestWatchedAt || watchedAt > latestWatchedAt)) {
          latestWatchedAt = watchedAt;
          nextLesson = lesson;
        }
      }
      nextLesson = nextLesson ?? watchable[0] ?? null;
    }

    const nextProgress = nextLesson
      ? progressByLesson.get(nextLesson.id)
      : undefined;
    let lastWatchedAt: Date | null = null;
    for (const lesson of classLessons) {
      const watchedAt = progressByLesson.get(lesson.id)?.lastWatchedAt;
      if (watchedAt && (!lastWatchedAt || watchedAt > lastWatchedAt)) {
        lastWatchedAt = watchedAt;
      }
    }

    const progress: MasterclassProgress = {
      totalLessons,
      completedLessons,
      percent,
      nextLessonId: nextLesson?.id ?? null,
      nextLessonTitle: nextLesson
        ? localizedLessonTitle(nextLesson, locale)
        : null,
      resumePositionSec: nextProgress?.positionSec ?? 0,
      started: lastWatchedAt !== null,
      completed: totalLessons > 0 && completedLessons === totalLessons,
      lastWatchedAt: lastWatchedAt?.toISOString() ?? null,
    };

    // The hero is the in-progress class the student touched most recently.
    if (
      nextLesson &&
      lastWatchedAt &&
      (!continueWatchedAt || lastWatchedAt > continueWatchedAt)
    ) {
      continueWatchedAt = lastWatchedAt;
      continueWatching = {
        slug: masterclass.slug,
        title: masterclass.title,
        coverUrl: masterclass.coverUrl,
        lessonId: nextLesson.id,
        lessonTitle: localizedLessonTitle(nextLesson, locale),
        positionSec: nextProgress?.positionSec ?? 0,
        durationSec: nextLesson.durationSec,
        percent,
      };
    }

    return { ...masterclass, progress };
  });

  const libraryDurationSec = owned.reduce(
    (total, masterclass) => total + masterclass.durationSec,
    0,
  );

  return {
    owned,
    free,
    continueWatching,
    totals: {
      ownedCount: owned.length,
      completedLessons: completedLessonsTotal,
      libraryDurationSec,
    },
  };
}
