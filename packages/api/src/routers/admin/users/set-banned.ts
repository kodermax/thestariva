import { eq, session, sql, user } from "@thestariva/db";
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

    const result = (await context.db.execute(sql`
      with updated_user as (
        update ${user}
        set
          "banned" = ${input.banned},
          "ban_reason" = ${input.banned ? input.reason || null : null},
          "ban_expires" = null,
          "updated_at" = now()
        where ${user.id} = ${input.id}
        returning ${user.id}
      ), deleted_sessions as (
        delete from ${session}
        where ${session.userId} in (select "id" from updated_user)
          and ${input.banned}::boolean
        returning ${session.id}
      )
      select "id" from updated_user
    `)) as { rows: { id: string }[] };

    if (!result.rows[0]) throw errors.NOT_FOUND();

    const updated = await context.db.query.user.findFirst({
      where: eq(user.id, input.id),
    });
    if (!updated) throw errors.NOT_FOUND();

    return updated;
  });
