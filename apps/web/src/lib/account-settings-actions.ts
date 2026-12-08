"use server";

import { logger } from "@thestariva/config";
import { and, session as authSession, db, eq } from "@thestariva/db";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, getSession } from "~/auth/server";

export type AccountSettingsState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      reason: "unauthorized" | "validation" | "generic";
      fields?: {
        name?: boolean;
        language?: boolean;
      };
    };

const accountSettingsSchema = z.object({
  name: z.string().trim().min(2).max(30),
  language: z.enum(["en", "fr", "es", "ru", "de"]),
});

export async function updateAccountSettingsAction(
  _previousState: AccountSettingsState,
  formData: FormData,
): Promise<AccountSettingsState> {
  const session = await getSession();
  if (!session?.user) return { status: "error", reason: "unauthorized" };

  const parsed = accountSettingsSchema.safeParse({
    name: formData.get("name"),
    language: formData.get("language"),
  });
  if (!parsed.success) {
    const fields = { name: false, language: false };
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "name") fields.name = true;
      if (issue.path[0] === "language") fields.language = true;
    }
    return { status: "error", reason: "validation", fields };
  }

  try {
    await auth.api.updateUser({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    logger.error("account.settings_update_failed", error);
    return { status: "error", reason: "generic" };
  }

  refresh();
  return { status: "success" };
}

export type SetPasswordState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      reason: "unauthorized" | "validation" | "generic";
    };

const setPasswordSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword);

export async function setPasswordAction(
  formData: FormData,
): Promise<SetPasswordState> {
  const session = await getSession();
  if (!session?.user) return { status: "error", reason: "unauthorized" };

  const parsed = setPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { status: "error", reason: "validation" };

  try {
    await auth.api.setPassword({
      body: { newPassword: parsed.data.newPassword },
      headers: await headers(),
    });
  } catch (error) {
    logger.error("account.set_password_failed", error);
    return { status: "error", reason: "generic" };
  }

  refresh();
  return { status: "success" };
}

export type RevokeSessionState =
  | { status: "success" }
  | {
      status: "error";
      reason: "unauthorized" | "current" | "generic";
    };

export async function revokeSessionAction(
  sessionId: string,
): Promise<RevokeSessionState> {
  const session = await getSession();
  if (!session?.user) return { status: "error", reason: "unauthorized" };
  if (!z.string().min(1).safeParse(sessionId).success) {
    return { status: "error", reason: "generic" };
  }

  try {
    const [target] = await db
      .select({ token: authSession.token })
      .from(authSession)
      .where(
        and(
          eq(authSession.id, sessionId),
          eq(authSession.userId, session.user.id),
        ),
      )
      .limit(1);
    if (!target) return { status: "error", reason: "generic" };
    if (target.token === session.session.token) {
      return { status: "error", reason: "current" };
    }

    await auth.api.revokeSession({
      body: { token: target.token },
      headers: await headers(),
    });
  } catch (error) {
    logger.error("account.revoke_session_failed", error);
    return { status: "error", reason: "generic" };
  }

  refresh();
  return { status: "success" };
}
