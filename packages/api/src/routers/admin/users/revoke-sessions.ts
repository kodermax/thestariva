import { eq, session, sql, user } from "@acme/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Revoke every session belonging to a user without changing the account.
 */
export const revokeSessions = adminProcedure
  .errors({ NOT_FOUND: { message: "Пользователь не найден" } })
  .input(z.object({ id: z.string().min(1) }))
  .handler(async ({ context, input, errors }) => {
    const found = await context.db.query.user.findFirst({
      where: eq(user.id, input.id),
      columns: { id: true },
    });
    if (!found) throw errors.NOT_FOUND();

    const [before] = await context.db
      .select({ count: sql<number>`count(*)::int` })
      .from(session)
      .where(eq(session.userId, input.id));
    await context.db.delete(session).where(eq(session.userId, input.id));

    return { revoked: before?.count ?? 0 };
  });
