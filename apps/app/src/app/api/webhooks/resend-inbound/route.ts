import { logger } from "@thestariva/config";
import { dispatchBoostySalesSync } from "@thestariva/jobs";
import { Webhook } from "svix";
import { z } from "zod";
import { baseEnv } from "~/env";

const inboundEventSchema = z.looseObject({
  type: z.string(),
});

/**
 * Resend inbound email webhook. Boosty sends purchase notifications to the
 * blog mailbox; every received email triggers the (idempotent, self-healing)
 * Boosty sales sync — the email content itself is never parsed.
 *
 * Setup: Resend dashboard → Receiving → point the inbound address MX/forward
 * at Resend, then add this endpoint as a webhook for `email.received` and put
 * its signing secret into RESEND_INBOUND_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = baseEnv.RESEND_INBOUND_WEBHOOK_SECRET;
  if (!secret) {
    logger.error("boosty.webhook_missing_secret", undefined);
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const body = await request.text();
  const headers = {
    "svix-id": request.headers.get("svix-id") ?? "",
    "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
    "svix-signature": request.headers.get("svix-signature") ?? "",
  };

  try {
    new Webhook(secret).verify(body, headers);
  } catch (error) {
    logger.warn("boosty.webhook_bad_signature", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = inboundEventSchema.safeParse(json);
  if (!parsed.success) {
    logger.warn("boosty.webhook_bad_payload", {
      error: parsed.error.message,
    });
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (parsed.data.type !== "email.received") {
    return Response.json({ ok: true, ignored: parsed.data.type });
  }

  try {
    await dispatchBoostySalesSync();
  } catch (error) {
    // 500 lets Resend retry the webhook; the sync itself is idempotent.
    logger.error("boosty.sales_sync_failed", error);
    return Response.json({ error: "Sync failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
