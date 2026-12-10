import { type EmailLocale, logger } from "@thestariva/config";
import { type Database, db, eq, user as userTable } from "@thestariva/db";
import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getSessionFromCtx } from "better-auth/api";
import { admin, emailOTP, oAuthProxy } from "better-auth/plugins";

import { recordUserAuthEvent } from "./auth-events";
import { resolveAuthEmailLocale } from "./email-locale";
import { ADMIN_ROLE, hasAdminRole, isAdminEmail } from "./roles";
import { getSessionMetadata } from "./session-metadata";

export function initAuth<
  TExtraPlugins extends BetterAuthPlugin[] = [],
>(options: {
  baseUrl: string;
  productionUrl: string;
  secret: string | undefined;
  googleClientId?: string;
  googleClientSecret?: string;
  sendEmail?: (data: {
    email: string;
    otp?: string;
    url?: string;
    type:
      | "sign-in"
      | "email-verification"
      | "forget-password"
      | "change-email"
      /** The code sent to the current address before it is changed. */
      | "change-email-current";
    /** Resolved from the account preference, locale cookie or browser language. */
    locale: EmailLocale;
  }) => Promise<void>;
  /**
   * Runs a promise after the response is sent (e.g. Next.js `after`, Vercel
   * `waitUntil`). Without it, emails are awaited inside the request.
   */
  runInBackground?: (promise: Promise<unknown>) => void;
  extraPlugins?: TExtraPlugins;
  /** Defaults to the app database; tests pass an in-memory PGlite one. */
  database?: Database;
}) {
  const database = options.database ?? db;
  const getUserLanguage = async (email: string) => {
    const rows = await database
      .select({ language: userTable.language })
      .from(userTable)
      .where(eq(userTable.email, email))
      .limit(1);
    return rows[0]?.language;
  };
  const config = {
    database: drizzleAdapter(database, {
      provider: "pg",
    }),
    baseURL: options.baseUrl,
    secret: options.secret,
    /**
     * OTP, password-reset and verification emails go through Better Auth's
     * background tasks: the response no longer waits for the email provider,
     * so a slow or failing provider can't break sign-in, and response time
     * doesn't reveal whether an account exists. Failures are logged.
     * @see https://www.better-auth.com/docs/reference/options#advanced
     */
    ...(options.runInBackground && {
      advanced: {
        backgroundTasks: { handler: options.runInBackground },
      },
    }),
    /**
     * Built-in rate limiting protects auth endpoints (sign-in, OTP, password
     * reset) from brute-force and abuse. Tune per environment as needed.
     *
     * Counters live in Postgres (`rate_limits` table) so limits hold across
     * serverless invocations and multiple instances; the default in-memory
     * store is per-process and effectively disabled on Vercel.
     * @see https://www.better-auth.com/docs/concepts/rate-limit
     */
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
    },
    user: {
      additionalFields: {
        language: {
          type: "string",
          required: false,
          input: true,
          defaultValue: "en",
        },
      },
    },
    session: {
      additionalFields: {
        city: { type: "string", required: false, input: false },
        region: { type: "string", required: false, input: false },
        country: { type: "string", required: false, input: false },
        timezone: { type: "string", required: false, input: false },
        latitude: { type: "string", required: false, input: false },
        longitude: { type: "string", required: false, input: false },
        locale: { type: "string", required: false, input: false },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      // Password sign-up would create an unverified account for any address
      // (see requireEmailVerification above): whoever types it first owns it,
      // and blocks the real owner from signing in with Google. New accounts
      // come from a sign-in code or Google; the password is set later.
      disableSignUp: true,
      // A reset is usually a reaction to a compromised password: end every
      // existing session too, otherwise an intruder stays signed in.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }, request) => {
        if (options.sendEmail) {
          const locale = resolveAuthEmailLocale({
            userLanguage: await getUserLanguage(user.email),
            headers: request?.headers,
          });
          await options.sendEmail({
            email: user.email,
            url,
            type: "forget-password",
            locale,
          });
        }
      },
    },
    plugins: [
      oAuthProxy({
        productionURL: options.productionUrl,
      }),
      emailOTP({
        changeEmail: {
          enabled: true,
          verifyCurrentEmail: true,
        },
        async sendVerificationOTP(data, ctx) {
          if (options.sendEmail) {
            // Better Auth labels the code sent to the current address of an
            // email change "email-verification", the same as for a new
            // account. Only its reader differs: the signed-in owner.
            const session =
              data.type === "email-verification" && ctx
                ? await getSessionFromCtx(ctx, { disableRefresh: true })
                : null;
            const accountEmail =
              data.type === "change-email"
                ? (ctx?.context.session?.user.email ?? data.email)
                : data.email;
            const locale = resolveAuthEmailLocale({
              userLanguage: await getUserLanguage(accountEmail),
              headers: ctx?.headers,
            });
            await options.sendEmail({
              email: data.email,
              otp: data.otp,
              type:
                session?.user.email === data.email
                  ? "change-email-current"
                  : data.type,
              locale,
            });
          }
        },
      }),
      /**
       * Roles, bans and impersonation; endpoints under /api/auth/admin/*
       * (`authClient.admin.*`). `adminProcedure` checks the same role.
       * @see https://www.better-auth.com/docs/plugins/admin
       */
      admin({ adminRoles: [ADMIN_ROLE] }),
      ...(options.extraPlugins ?? []),
    ],
    // ADMIN_EMAILS bootstrap: listed emails sign up as admins, and existing
    // listed accounts are promoted on their next sign-in.
    databaseHooks: {
      user: {
        create: {
          async before(user, ctx) {
            const language = resolveAuthEmailLocale({ headers: ctx?.headers });
            const data = { ...user, language };
            if (!isAdminEmail(user.email)) return { data };
            return { data: { ...data, role: ADMIN_ROLE } };
          },
        },
      },
      session: {
        create: {
          async before(session, ctx) {
            if (!ctx?.headers) return;
            const metadata = getSessionMetadata(ctx.headers);
            if (Object.keys(metadata).length === 0) return;
            return { data: { ...session, ...metadata } };
          },
          async after(session, ctx) {
            // Changing the password (with revokeOtherSessions) rotates the
            // current session; that is not a new sign-in.
            if (ctx?.path !== "/change-password") {
              await recordUserAuthEvent(database, session, ctx);
            }
            if (!ctx) return;
            const adapter = ctx.context.internalAdapter;
            const user = await adapter.findUserById(session.userId);
            if (!user || !isAdminEmail(user.email)) return;
            // `role` comes from the admin plugin; the adapter types the base user.
            if (hasAdminRole((user as { role?: unknown }).role)) return;
            await adapter.updateUser(user.id, { role: ADMIN_ROLE });
          },
        },
      },
    },
    socialProviders:
      options.googleClientId && options.googleClientSecret
        ? {
            google: {
              clientId: options.googleClientId,
              clientSecret: options.googleClientSecret,
              redirectURI: `${options.productionUrl}/api/auth/callback/google`,
            },
          }
        : {},
    onAPIError: {
      onError(error) {
        logger.error("auth.api_error", error);
      },
    },
  } satisfies BetterAuthOptions;

  return betterAuth(config);
}

export type Auth = ReturnType<typeof initAuth>;
export type Session = Auth["$Infer"]["Session"];
