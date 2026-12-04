import { and, eq, Lesson, Masterclass } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Reorder the lessons of a masterclass: pass the lesson ids in the desired
 * order; sortOrder becomes the position in the array.
 *
 * @example client.admin.lessons.reorder({ masterclassId, lessonIds: [...] })
 */
export const reorder = adminProcedure
  .errors({
    BAD_REQUEST: {
      message:
        "Список должен содержать каждый урок мастер-класса ровно один раз",
    },
  })
  .input(
    z.object({
      masterclassId: z.uuid(),
      lessonIds: z.array(z.uuid()).min(1),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    await context.db.transaction(async (tx) => {
      // Serialize with creates and other reorders of this masterclass.
      await tx
        .select({ id: Masterclass.id })
        .from(Masterclass)
        .where(eq(Masterclass.id, input.masterclassId))
        .for("update");

      const current = await tx
        .select({ id: Lesson.id })
        .from(Lesson)
        .where(eq(Lesson.masterclassId, input.masterclassId))
        .for("update");

      const uniqueIds = new Set(input.lessonIds);
      const isExactPermutation =
        uniqueIds.size === input.lessonIds.length &&
        current.length === input.lessonIds.length &&
        current.every((lesson) => uniqueIds.has(lesson.id));

      if (!isExactPermutation) throw errors.BAD_REQUEST();

      for (const [index, id] of input.lessonIds.entries()) {
        await tx
          .update(Lesson)
          .set({ sortOrder: index })
          .where(
            and(
              eq(Lesson.id, id),
              eq(Lesson.masterclassId, input.masterclassId),
            ),
          );
      }
    });

    return context.db.query.Lesson.findMany({
      where: eq(Lesson.masterclassId, input.masterclassId),
      orderBy: (lessons, { asc }) => [asc(lessons.sortOrder)],
    });
  });
