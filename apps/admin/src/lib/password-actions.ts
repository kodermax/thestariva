"use server";

import { logger } from "@thestariva/config";
import {
  type SetPasswordFormValues,
  setPasswordFormSchema,
} from "@thestariva/validators";
import { refresh } from "next/cache";
import { headers } from "next/headers";

import { auth, getSession } from "~/auth/server";

export type SetPasswordActionResult =
  | { status: "success" }
  | {
      status: "error";
      reason: "unauthorized" | "validation" | "generic";
    };

export async function setPasswordAction(
  values: SetPasswordFormValues,
): Promise<SetPasswordActionResult> {
  const session = await getSession();
  if (!session?.user) return { status: "error", reason: "unauthorized" };

  const parsed = setPasswordFormSchema.safeParse(values);
  if (!parsed.success) return { status: "error", reason: "validation" };

  try {
    // Better Auth exposes setPassword only on the server API: it links the
    // credential account for users who signed up with a code or Google.
    await auth.api.setPassword({
      body: { newPassword: parsed.data.newPassword },
      headers: await headers(),
    });
  } catch (error) {
    logger.error("settings.set_password_failed", error);
    return { status: "error", reason: "generic" };
  }

  refresh();
  return { status: "success" };
}
