import {
  eq,
  isUniqueViolation,
  Masterclass,
  UpdateMasterclassSchema,
} from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Update masterclass fields (including status draft/published).
 *
 * @example client.admin.masterclasses.update({ id, status: "published" })
 */
export const update = adminProcedure
  .errors({
    NOT_FOUND: { message: "Мастер-класс не найден" },
    CONFLICT: { message: "Мастер-класс с таким slug уже существует" },
  })
  .input(z.object({ id: z.uuid() }).extend(UpdateMasterclassSchema.shape))
  .handler(async ({ context, input, errors }) => {
    const { id, ...values } = input;

    try {
      const [masterclass] = await context.db
        .update(Masterclass)
        .set(values)
        .where(eq(Masterclass.id, id))
        .returning();

      if (!masterclass) throw errors.NOT_FOUND();
      return masterclass;
    } catch (error) {
      if (isUniqueViolation(error, "masterclasses_slug_unique")) {
        throw errors.CONFLICT();
      }
      throw error;
    }
  });
