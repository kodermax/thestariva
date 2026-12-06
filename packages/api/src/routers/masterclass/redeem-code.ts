import {
  ActivationCode,
  and,
  eq,
  isNull,
  Masterclass,
  MasterclassEnrollment,
  or,
} from "@thestariva/db";
import { z } from "zod";

import { protectedProcedure } from "../../orpc";

const codeSchema = z
  .string()
  .trim()
  .min(4)
  .max(16)
  .transform((value) => value.toUpperCase().replace(/\s+/g, ""));

/**
 * Redeems a one-time Boosty activation code and enrolls the caller in the
 * matching masterclass. Re-entering your own code is harmless; somebody
 * else's redeemed code is a typed conflict.
 *
 * @example client.masterclass.redeemCode({ code: "K7PX-9M2W" })
 */
export const redeemCode = protectedProcedure
  .errors({
    NOT_FOUND: { message: "Код не найден. Проверьте буквы и цифры" },
    CONFLICT: { message: "Этот код уже активирован другим аккаунтом" },
  })
  .input(z.object({ code: codeSchema }))
  .handler(async ({ context, input, errors }) => {
    const userId = context.session.user.id;

    return context.db.transaction(async (tx) => {
      const [code] = await tx
        .select()
        .from(ActivationCode)
        .where(eq(ActivationCode.code, input.code))
        .limit(1);

      if (!code) throw errors.NOT_FOUND();
      // A redeemed code may only be re-entered by its owner. `redeemedByUserId`
      // alone is not enough: it becomes null if the owner account is deleted,
      // and the code must stay burned rather than silently transfer.
      if (
        code.redeemedAt &&
        (!code.redeemedByUserId || code.redeemedByUserId !== userId)
      ) {
        throw errors.CONFLICT();
      }

      const [masterclass] = await tx
        .select()
        .from(Masterclass)
        .where(
          and(
            eq(Masterclass.id, code.masterclassId),
            eq(Masterclass.status, "published"),
          ),
        )
        .limit(1);
      if (!masterclass) throw errors.NOT_FOUND();

      if (!code.redeemedAt) {
        const [updated] = await tx
          .update(ActivationCode)
          .set({ redeemedAt: new Date(), redeemedByUserId: userId })
          .where(
            and(
              eq(ActivationCode.id, code.id),
              isNull(ActivationCode.redeemedAt),
              or(
                isNull(ActivationCode.redeemedByUserId),
                eq(ActivationCode.redeemedByUserId, userId),
              ),
            ),
          )
          .returning({ id: ActivationCode.id });
        if (!updated) throw errors.CONFLICT();
      }

      await tx
        .insert(MasterclassEnrollment)
        .values({
          userId,
          masterclassId: masterclass.id,
          source: "activation",
          activationCodeId: code.id,
        })
        .onConflictDoNothing({
          target: [
            MasterclassEnrollment.userId,
            MasterclassEnrollment.masterclassId,
          ],
        });

      const [enrollment] = await tx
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
  });
