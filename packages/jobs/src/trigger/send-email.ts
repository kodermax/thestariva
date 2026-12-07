import { sendTemplateEmail, type TemplateEmail } from "@thestariva/emails";
import { task } from "@trigger.dev/sdk";

/**
 * Sends a template email with retries.
 *
 * Enqueue it through `dispatchEmail` from `@thestariva/jobs`, which falls back
 * to sending inline when Trigger.dev isn't configured.
 */
export const sendEmailTask = task({
  id: "send-email",
  maxDuration: 30,
  retry: {
    maxAttempts: 6,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 300_000,
    randomize: true,
  },
  run: async (payload: TemplateEmail) => {
    await sendTemplateEmail(payload);

    return { template: payload.template, recipients: payload.to.length };
  },
});
