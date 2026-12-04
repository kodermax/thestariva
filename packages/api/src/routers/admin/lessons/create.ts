import { CreateLessonSchema, eq, Lesson, max } from "@acme/db";

import { adminProcedure } from "../../../orpc";

/**
 * Add a lesson to a masterclass. sortOrder defaults to the end of the list.
 *
 * @example client.admin.lessons.create({ masterclassId, title: "Урок 1" })
 */
export const create = adminProcedure
  .input(CreateLessonSchema)
  .handler(async ({ context, input }) => {
    if (input.sortOrder === undefined) {
      const [row] = await context.db
        .select({ value: max(Lesson.sortOrder) })
        .from(Lesson)
        .where(eq(Lesson.masterclassId, input.masterclassId));
      input.sortOrder = (row?.value ?? -1) + 1;
    }

    const [lesson] = await context.db.insert(Lesson).values(input).returning();
    if (!lesson) throw new Error("Insert returned no row");
    return lesson;
  });
