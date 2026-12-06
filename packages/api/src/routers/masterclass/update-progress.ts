import {
  and,
  eq,
  LessonProgress,
  MasterclassEnrollment,
  sql,
} from "@thestariva/db";
import { z } from "zod";

import { getLessonAccess } from "../../lib/masterclass-access";
import { protectedProcedure } from "../../orpc";

/**
 * Upserts the caller's playback position. Completion is sticky so rewinding
 * for a re-watch never erases progress; watching a free masterclass lazily adds it to the
 * library so the dashboard can continue where the student stopped.
 *
 * @example client.masterclass.updateProgress({ lessonId, positionSec: 120 })
 */
export const updateProgress = protectedProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    FORBIDDEN: { message: "Этот урок пока недоступен вашему аккаунту" },
  })
  .input(
    z.object({
      lessonId: z.uuid(),
      positionSec: z
        .number()
        .int()
        .min(0)
        .max(24 * 60 * 60),
      durationSec: z
        .number()
        .int()
        .positive()
        .max(24 * 60 * 60)
        .optional(),
      completed: z.boolean().optional(),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const userId = context.session.user.id;
    const access = await getLessonAccess(context.db, userId, input.lessonId);
    if (access?.masterclass.status !== "published") {
      throw errors.NOT_FOUND();
    }
    if (!access.canWatch) throw errors.FORBIDDEN();

    return context.db.transaction(async (tx) => {
      let enrollment = access.enrollment;
      if (!enrollment && access.masterclass.priceCents === 0) {
        await tx
          .insert(MasterclassEnrollment)
          .values({
            userId,
            masterclassId: access.masterclass.id,
            source: "free",
          })
          .onConflictDoNothing({
            target: [
              MasterclassEnrollment.userId,
              MasterclassEnrollment.masterclassId,
            ],
          });
        const [created] = await tx
          .select()
          .from(MasterclassEnrollment)
          .where(
            and(
              eq(MasterclassEnrollment.userId, userId),
              eq(MasterclassEnrollment.masterclassId, access.masterclass.id),
            ),
          )
          .limit(1);
        enrollment = created ?? null;
      }

      const durationSec = input.durationSec ?? access.lesson.durationSec;
      const completed =
        input.completed ??
        (durationSec ? input.positionSec / durationSec >= 0.9 : false);
      const now = new Date();

      // Lock the existing row so a concurrent save waits and then reads the
      // completedAt we are about to commit — otherwise a rewound report could
      // overwrite a completion that was already fixed.
      const [existing] = await tx
        .select()
        .from(LessonProgress)
        .where(
          and(
            eq(LessonProgress.userId, userId),
            eq(LessonProgress.lessonId, input.lessonId),
          ),
        )
        .limit(1)
        .for("update");

      const positionSec = input.positionSec;
      const completedAt = existing?.completedAt ?? (completed ? now : null);

      if (existing) {
        await tx
          .update(LessonProgress)
          .set({ positionSec, completedAt, lastWatchedAt: now })
          .where(eq(LessonProgress.id, existing.id));
      } else {
        // Two first-time saves can race past the select above; the upsert
        // keeps the loser from dying on the unique index, and completion
        // stays sticky through the coalesce.
        await tx
          .insert(LessonProgress)
          .values({
            userId,
            lessonId: input.lessonId,
            positionSec,
            completedAt,
            lastWatchedAt: now,
          })
          .onConflictDoUpdate({
            target: [LessonProgress.userId, LessonProgress.lessonId],
            set: {
              positionSec,
              completedAt: sql`coalesce(${LessonProgress.completedAt}, ${completedAt})`,
              lastWatchedAt: now,
            },
          });
      }

      if (enrollment) {
        await tx
          .update(MasterclassEnrollment)
          .set({ lastViewedAt: now })
          .where(eq(MasterclassEnrollment.id, enrollment.id));
      }

      return {
        lessonId: input.lessonId,
        positionSec,
        completed: Boolean(completedAt),
        lastWatchedAt: now,
      };
    });
  });
