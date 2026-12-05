import { eq, Lesson, UpdateLessonSchema } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Update lesson title/description/sortOrder. Video fields are managed by
 * the upload pipeline (`admin.uploads.*`), not editable here.
 *
 * @example client.admin.lessons.update({ id, title: "Новое название" })
 */
export const update = adminProcedure
  .errors({ NOT_FOUND: { message: "Урок не найден" } })
  .input(z.object({ id: z.uuid() }).extend(UpdateLessonSchema.shape))
  .handler(async ({ context, input, errors }) => {
    const { id, ...values } = input;

    const [lesson] = await context.db
      .update(Lesson)
      .set(values)
      .where(eq(Lesson.id, id))
      .returning();

    if (!lesson) throw errors.NOT_FOUND();
    return lesson;
  });
