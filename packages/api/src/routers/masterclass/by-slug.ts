import {
  and,
  eq,
  inArray,
  LessonProgress,
  MasterclassEnrollment,
} from "@thestariva/db";
import { z } from "zod";

import { isMasterclassReleased } from "../../lib/masterclass-access";
import { protectedProcedure } from "../../orpc";

function materialUrl(key: string) {
  if (key.startsWith("https://")) return key;
  // Imported PDFs predate object storage and are still served by the legacy
  // CDN. New storage-native material delivery should replace this fallback
  // together with the video migration.
  return `https://cdn.stariva.ru/${key.replace(/^\/+/, "")}`;
}

/**
 * Masterclass detail shaped for the student UI. Paid-only instructions and
 * files are deliberately omitted until the caller has full access; lesson
 * rows never expose storage keys.
 *
 * @example client.masterclass.bySlug({ slug: "macrame-tree" })
 */
export const bySlug = protectedProcedure
  .errors({ NOT_FOUND: { message: "Мастер-класс не найден" } })
  .input(z.object({ slug: z.string().min(2).max(256) }))
  .handler(async ({ context, input, errors }) => {
    const masterclass = await context.db.query.Masterclass.findFirst({
      where: (mc, { and: andOp, eq: eqOp }) =>
        andOp(eqOp(mc.slug, input.slug), eqOp(mc.status, "published")),
      with: {
        lessons: {
          orderBy: (lessons, { asc }) => [
            asc(lessons.sortOrder),
            asc(lessons.createdAt),
          ],
        },
      },
    });
    if (!masterclass) throw errors.NOT_FOUND();

    const userId = context.session.user.id;
    const lessonIds = masterclass.lessons.map((lesson) => lesson.id);
    const [enrollmentRows, progressRows] = await Promise.all([
      context.db
        .select()
        .from(MasterclassEnrollment)
        .where(
          and(
            eq(MasterclassEnrollment.masterclassId, masterclass.id),
            eq(MasterclassEnrollment.userId, userId),
          ),
        )
        .limit(1),
      lessonIds.length > 0
        ? context.db
            .select()
            .from(LessonProgress)
            .where(
              and(
                eq(LessonProgress.userId, userId),
                inArray(LessonProgress.lessonId, lessonIds),
              ),
            )
        : Promise.resolve([]),
    ]);

    const enrollment = enrollmentRows[0] ?? null;
    const progressByLesson = new Map(
      progressRows.map((progress) => [progress.lessonId, progress]),
    );
    const isReleased = isMasterclassReleased(masterclass);
    const hasFullAccess = masterclass.priceCents === 0 || enrollment !== null;
    const completedLessons = masterclass.lessons.filter(
      (lesson) => progressByLesson.get(lesson.id)?.completedAt,
    ).length;
    const totalLessons = masterclass.lessons.length;
    const nextLesson =
      masterclass.lessons.find(
        (lesson) =>
          !progressByLesson.get(lesson.id)?.completedAt &&
          isReleased &&
          ((lesson.videoStatus === "ready" && Boolean(lesson.hlsKey)) ||
            Boolean(lesson.legacyVideoKey)),
      ) ?? null;

    return {
      id: masterclass.id,
      slug: masterclass.slug,
      title: masterclass.title,
      subtitle: masterclass.subtitle,
      description: masterclass.description,
      coverUrl: masterclass.coverUrl,
      briefImageUrl: masterclass.briefImageUrl,
      category: masterclass.category,
      level: masterclass.level,
      priceCents: masterclass.priceCents,
      currency: masterclass.currency,
      featured: masterclass.featured,
      releaseAt: masterclass.releaseAt,
      isReleased,
      boostyUrl: masterclass.boostyUrl,
      supportChatUrl: hasFullAccess ? masterclass.supportChatUrl : null,
      whatYouLearn: masterclass.whatYouLearn,
      materials: masterclass.materials,
      access: {
        enrolled: enrollment !== null,
        enrollmentSource: enrollment?.source ?? null,
        hasFullAccess,
        canBuy: !hasFullAccess && masterclass.priceCents > 0,
      },
      brief:
        hasFullAccess && isReleased
          ? {
              howTo: masterclass.briefHowTo,
              outro: masterclass.briefOutro,
              imageUrl: masterclass.briefImageUrl,
              files: masterclass.materialFiles.map((file) => ({
                label: file.label,
                url: materialUrl(file.key),
              })),
            }
          : null,
      progress: {
        completedLessons,
        totalLessons,
        percent:
          totalLessons === 0
            ? 0
            : Math.round((completedLessons / totalLessons) * 100),
        nextLessonId: nextLesson?.id ?? null,
        lastViewedAt: enrollment?.lastViewedAt ?? null,
      },
      lessons: masterclass.lessons.map((lesson, index) => {
        const progress = progressByLesson.get(lesson.id);
        const canWatch =
          isReleased &&
          (hasFullAccess || lesson.free) &&
          ((lesson.videoStatus === "ready" && Boolean(lesson.hlsKey)) ||
            Boolean(lesson.legacyVideoKey));
        return {
          id: lesson.id,
          number: index + 1,
          title: lesson.title,
          description: lesson.description,
          sortOrder: lesson.sortOrder,
          free: lesson.free,
          durationSec: lesson.durationSec,
          videoStatus: lesson.videoStatus,
          canWatch,
          locked: !canWatch,
          positionSec: progress?.positionSec ?? 0,
          completed: Boolean(progress?.completedAt),
          lastWatchedAt: progress?.lastWatchedAt ?? null,
        };
      }),
    };
  });
