import "server-only";

import { initAuth } from "@thestariva/auth";
import { type EmailLocale, logger } from "@thestariva/config";
import { dispatchEmail } from "@thestariva/jobs";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { after } from "next/server";
import { cache } from "react";
import { env } from "~/env";

const vercelUrl =
  env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
    : env.VERCEL_ENV === "preview" && env.VERCEL_URL
      ? `https://${env.VERCEL_URL}`
      : undefined;

// `env.PORT` can be undefined despite its schema default: with
// `skipValidation` (CI) t3-env never runs the Zod default.
const baseUrl =
  env.SITE_URL ?? vercelUrl ?? `http://localhost:${env.PORT ?? 3001}`;
const productionUrl = env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
  : baseUrl;

export const auth = initAuth({
  baseUrl,
  productionUrl,
  secret: env.AUTH_SECRET,
  googleClientId: env.AUTH_GOOGLE_ID,
  googleClientSecret: env.AUTH_GOOGLE_SECRET,
  extraPlugins: [nextCookies()],
  // Send emails after the response. `after` only works inside a request
  // (route handler, server action); elsewhere the promise, which Better Auth
  // already guards with `.catch`, just runs unawaited.
  runInBackground: (promise) => {
    try {
      after(promise);
    } catch {
      void promise;
    }
  },
  // Used by the emailOTP plugin and password reset. Goes through the
  // Trigger.dev `send-email` task when TRIGGER_SECRET_KEY is set, inline otherwise.
  sendEmail: async ({
    email,
    otp,
    url,
    type,
    locale,
  }: {
    email: string;
    otp?: string;
    url?: string;
    type:
      | "sign-in"
      | "email-verification"
      | "forget-password"
      | "change-email"
      | "change-email-current";
    locale: EmailLocale;
  }) => {
    if (type === "forget-password") {
      if (!url) {
        logger.error("auth.reset_email_missing_url");
        throw new Error(
          "Cannot send password reset email: reset URL is missing",
        );
      }
      await dispatchEmail({
        template: "reset-password",
        to: [email],
        props: { resetLink: url, locale },
      });
    } else {
      if (!otp) {
        logger.error("auth.otp_email_missing_otp", undefined, { type });
        throw new Error(`Cannot send ${type} email: OTP is missing`);
      }
      await dispatchEmail({
        template: "otp-sign-in",
        to: [email],
        props: { otp, type, isSignUp: type !== "sign-in", locale },
      });
    }
  },
});

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);
