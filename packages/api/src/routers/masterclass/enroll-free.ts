import { and, eq, Masterclass, MasterclassEnrollment } from "@thestariva/db";
import { z } from "zod";

import { isMasterclassReleased } from "../../lib/masterclass-access";
import { protectedProcedure } from "../../orpc";

/**
 * Adds a free published masterclass to the student's library. Idempotent:
 * repeated clicks return the existing enrollment.
 *
 * @example client.masterclass.enrollFree({ masterclassId })
 */
export const enrollFree = protectedProcedure
  .errors({
    NOT_FOUND: { message: "Бесплатный мастер-класс не найден" },
    CONFLICT: { message: "Этот мастер-класс платный" },
  })
  .input(z.object({ masterclassId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [masterclass] = await context.db
      .select()
      .from(Masterclass)
      .where(
        and(
          eq(Masterclass.id, input.masterclassId),
          eq(Masterclass.status, "published"),
        ),
      )
      .limit(1);

    if (!masterclass || !isMasterclassReleased(masterclass)) {
      throw errors.NOT_FOUND();
    }
    if (masterclass.priceCents > 0) throw errors.CONFLICT();

    const userId = context.session.user.id;
    await context.db
      .insert(MasterclassEnrollment)
      .values({
        userId,
        masterclassId: masterclass.id,
        source: "free",
      })
      .onConflictDoNothing({
        target: [
          MasterclassEnrollment.userId,
          MasterclassEnrollment.masterclassId,
        ],
      });

    const [enrollment] = await context.db
      .select()
      .from(MasterclassEnrollment)
      .where(
        and(
          eq(MasterclassEnrollment.userId, userId),
          eq(MasterclassEnrollment.masterclassId, masterclass.id),
        ),
      )
      .limit(1);

    return {
      enrollment,
      masterclass: {
        id: masterclass.id,
        slug: masterclass.slug,
        title: masterclass.title,
      },
    };
  });
