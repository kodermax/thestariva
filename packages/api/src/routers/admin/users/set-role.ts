import { eq, user } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Promote or demote a user. Admins cannot remove their own admin role.
 */
export const setRole = adminProcedure
  .errors({
    NOT_FOUND: { message: "Пользователь не найден" },
    CONFLICT: { message: "Нельзя снять права администратора с самого себя" },
  })
  .input(
    z.object({
      id: z.string().min(1),
      role: z.enum(["user", "admin"]),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (input.id === context.session.user.id && input.role !== "admin") {
      throw errors.CONFLICT();
    }

    const [updated] = await context.db
      .update(user)
      .set({ role: input.role })
      .where(eq(user.id, input.id))
      .returning();

    if (!updated) throw errors.NOT_FOUND();
    return updated;
  });
