"use server";

import { logger } from "@thestariva/config";
import {
  ActivationCode,
  and,
  db,
  eq,
  isNull,
  Masterclass,
  MasterclassEnrollment,
  or,
} from "@thestariva/db";
import { refresh } from "next/cache";
import { z } from "zod";
import { getSession } from "~/auth/server";

export type RedeemCodeState =
  | { status: "idle" }
  | { status: "success"; slug: string; title: string }
  | {
      status: "error";
      reason: "invalid" | "notFound" | "conflict" | "unauthorized" | "generic";
    };

class RedeemError extends Error {
  constructor(readonly reason: "notFound" | "conflict") {
    super(reason);
  }
}

// Codes are issued as `XXXX-XXXX`, but students type them every way:
// lowercase, without the hyphen, with spaces. Normalize to the stored shape.
const codeSchema = z
  .string()
  .trim()
  .min(4)
  .max(16)
  .transform((value) => {
    const raw = value.toUpperCase().replace(/[\s-]+/g, "");
    return raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : raw;
  });

export async function redeemCodeAction(
  _previousState: RedeemCodeState,
  formData: FormData,
): Promise<RedeemCodeState> {
  const session = await getSession();
  if (!session?.user) return { status: "error", reason: "unauthorized" };

  const parsed = codeSchema.safeParse(formData.get("code"));
  if (!parsed.success) return { status: "error", reason: "invalid" };

  let unlocked: { slug: string; title: string } | undefined;
  try {
    await db.transaction(async (tx) => {
      const userId = session.user.id;
      const [code] = await tx
        .select()
        .from(ActivationCode)
        .where(eq(ActivationCode.code, parsed.data))
        .limit(1);

      if (!code) throw new RedeemError("notFound");
      // A redeemed code may only be re-entered by its owner. If the owner
      // account is deleted the reference becomes null, but the code stays burned.
      if (
        code.redeemedAt &&
        (!code.redeemedByUserId || code.redeemedByUserId !== userId)
      ) {
        throw new RedeemError("conflict");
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
      if (!masterclass) throw new RedeemError("notFound");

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
        if (!updated) throw new RedeemError("conflict");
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

      unlocked = { slug: masterclass.slug, title: masterclass.title };
    });
  } catch (error) {
    if (error instanceof RedeemError) {
      return { status: "error", reason: error.reason };
    }
    logger.error("account.redeem_code_failed", error);
    return { status: "error", reason: "generic" };
  }

  refresh();
  return unlocked
    ? { status: "success", slug: unlocked.slug, title: unlocked.title }
    : { status: "error", reason: "generic" };
}
