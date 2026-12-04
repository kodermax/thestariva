import { eq, Lesson } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Delete a lesson. Storage objects are left behind for now.
 *
 * @example client.admin.lessons.delete({ id })
 */
export const deleteLesson = adminProcedure
  .errors({ NOT_FOUND: { message: "Урок не найден" } })
  .input(z.object({ id: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [deleted] = await context.db
      .delete(Lesson)
      .where(eq(Lesson.id, input.id))
      .returning({ id: Lesson.id });

    if (!deleted) throw errors.NOT_FOUND();
    return { id: deleted.id };
  });
