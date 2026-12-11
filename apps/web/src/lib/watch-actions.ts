"use server";

import { z } from "zod";

import { getSession } from "~/auth/server";
import { saveProgress } from "~/lib/watch.server";

const progressSchema = z.object({
  lessonId: z.uuid(),
  positionSec: z
    .number()
    .int()
    .min(0)
    .max(24 * 60 * 60),
  durationSec: z
    .number()
    .int()
    .positive()
    .max(24 * 60 * 60)
    .optional(),
  completed: z.boolean().optional(),
});

export type SaveProgressResult =
  | { status: "ok" }
  | { status: "unauthorized" | "notFound" | "forbidden" | "invalid" };

export async function saveProgressAction(
  input: z.input<typeof progressSchema>,
): Promise<SaveProgressResult> {
  const session = await getSession();
  if (!session?.user) return { status: "unauthorized" };

  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid" };

  return saveProgress(session.user.id, parsed.data);
}
