import { and, eq, Lesson } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Reorder the lessons of a masterclass: pass the lesson ids in the desired
 * order; sortOrder becomes the position in the array.
 *
 * @example client.admin.lessons.reorder({ masterclassId, lessonIds: [...] })
 */
export const reorder = adminProcedure
  .input(
    z.object({
      masterclassId: z.uuid(),
      lessonIds: z.array(z.uuid()).min(1),
    }),
  )
  .handler(async ({ context, input }) => {
    await context.db.transaction(async (tx) => {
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
