import { eq, session, user } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Ban or unban a user. Banning also revokes every existing session.
 */
export const setBanned = adminProcedure
  .errors({
    NOT_FOUND: { message: "Пользователь не найден" },
    CONFLICT: { message: "Нельзя заблокировать самого себя" },
  })
  .input(
    z.object({
      id: z.string().min(1),
      banned: z.boolean(),
      reason: z.string().trim().max(500).optional(),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (input.id === context.session.user.id && input.banned) {
      throw errors.CONFLICT();
    }

    const [updated] = await context.db
      .update(user)
      .set({
        banned: input.banned,
        banReason: input.banned ? input.reason || null : null,
        banExpires: null,
      })
      .where(eq(user.id, input.id))
      .returning();

    if (!updated) throw errors.NOT_FOUND();

    if (input.banned) {
      await context.db.delete(session).where(eq(session.userId, input.id));
    }

    return updated;
  });
