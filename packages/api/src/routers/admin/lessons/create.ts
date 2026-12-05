import {
  CreateLessonSchema,
  eq,
  isForeignKeyViolation,
  Lesson,
  Masterclass,
  max,
} from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

/**
 * Add a lesson to a masterclass. sortOrder defaults to the end of the list.
 *
 * @example client.admin.lessons.create({ masterclassId, title: "Урок 1" })
 */
export const create = adminProcedure
  .errors({ NOT_FOUND: { message: "Мастер-класс не найден" } })
  .input(CreateLessonSchema)
  .handler(async ({ context, input, errors }) => {
    try {
      return await context.db.transaction(async (tx) => {
        // Serialize concurrent creates for this masterclass on the parent row,
        // so two requests cannot read the same max(sortOrder) and collide.
        await tx
          .select({ id: Masterclass.id })
          .from(Masterclass)
          .where(eq(Masterclass.id, input.masterclassId))
          .for("update");

        let sortOrder = input.sortOrder;
        if (sortOrder === undefined) {
          const [row] = await tx
            .select({ value: max(Lesson.sortOrder) })
            .from(Lesson)
            .where(eq(Lesson.masterclassId, input.masterclassId));
          sortOrder = (row?.value ?? -1) + 1;
        }

        const [lesson] = await tx
          .insert(Lesson)
          .values({ ...input, sortOrder })
          .returning();
        if (!lesson) throw new Error("Insert returned no row");
        return lesson;
      });
    } catch (error) {
      if (
        isForeignKeyViolation(
          error,
          "lessons_masterclass_id_masterclasses_id_fk",
        )
      ) {
        throw errors.NOT_FOUND();
      }
      throw error;
    }
  });
