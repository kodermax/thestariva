import { eq, user } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Permanently delete a user. Sessions, accounts and attribution cascade.
 *
 * @example client.admin.users.delete({ id })
 */
export const deleteUser = adminProcedure
  .errors({
    NOT_FOUND: { message: "Пользователь не найден" },
    CONFLICT: { message: "Нельзя удалить собственный аккаунт" },
  })
  .input(z.object({ id: z.string().min(1) }))
  .handler(async ({ context, input, errors }) => {
    if (input.id === context.session.user.id) {
      throw errors.CONFLICT();
    }

    const [deleted] = await context.db
      .delete(user)
      .where(eq(user.id, input.id))
      .returning({ id: user.id });

    if (!deleted) throw errors.NOT_FOUND();
    return { id: deleted.id };
  });
