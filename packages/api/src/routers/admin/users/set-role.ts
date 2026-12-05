import { isAdminEmail } from "@thestariva/auth/roles";
import { eq, user } from "@thestariva/db";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

/**
 * Promote or demote a user. Admins cannot remove their own admin role.
 */
export const setRole = adminProcedure
  .errors({
    NOT_FOUND: { message: "Пользователь не найден" },
    CONFLICT: { message: "Нельзя изменить роль администратора" },
  })
  .input(
    z.object({
      id: z.string().min(1),
      role: z.enum(["user", "admin"]),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    if (input.id === context.session.user.id && input.role !== "admin") {
      throw errors.CONFLICT({
        message: "Нельзя снять права администратора с самого себя",
      });
    }

    if (input.role !== "admin") {
      const target = await context.db.query.user.findFirst({
        where: eq(user.id, input.id),
        columns: { email: true },
      });
      if (!target) throw errors.NOT_FOUND();
      if (isAdminEmail(target.email)) {
        throw errors.CONFLICT({
          message:
            "Этот email входит в ADMIN_EMAILS: роль в базе не отзывает административный доступ",
        });
      }
    }

    const [updated] = await context.db
      .update(user)
      .set({ role: input.role })
      .where(eq(user.id, input.id))
      .returning();

    if (!updated) throw errors.NOT_FOUND();
    return updated;
  });
