import { eq, Masterclass } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Delete a masterclass. Lessons cascade (their video objects in storage
 * are left behind — cleanup is a manual operational task for now).
 *
 * @example client.admin.masterclasses.delete({ id })
 */
export const deleteMasterclass = adminProcedure
  .errors({ NOT_FOUND: { message: "Мастер-класс не найден" } })
  .input(z.object({ id: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [deleted] = await context.db
      .delete(Masterclass)
      .where(eq(Masterclass.id, input.id))
      .returning({ id: Masterclass.id });

    if (!deleted) throw errors.NOT_FOUND();
    return { id: deleted.id };
  });
