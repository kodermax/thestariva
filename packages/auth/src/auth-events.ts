import { logger } from "@thestariva/config";
import { type Database, UserAuthEvent } from "@thestariva/db";

type AuthEndpointContext = {
  path?: string;
  params?: Record<string, unknown>;
};

type SessionForAuthEvent = {
  id?: string;
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  timezone?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  locale?: string | null;
  impersonatedBy?: string | null;
  createdAt?: Date;
};

function present(value: string | null | undefined) {
  return value ? value : undefined;
}

/** Resolve the sign-in method from the Better Auth endpoint that created the session. */
export function resolveLoginMethod(
  context: AuthEndpointContext | undefined | null,
) {
  const path = context?.path;
  if (!path) return undefined;

  if (path.startsWith("/callback/")) {
    const provider = context?.params?.id;
    if (typeof provider === "string" && provider) return provider;
    return path.split("/").pop() || undefined;
  }
  if (path === "/one-tap/callback") return "google";
  if (path === "/sign-in/email" || path === "/sign-up/email") return "email";
  if (path === "/sign-in/email-otp") return "email-otp";
  if (path === "/sign-in/username") return "username";
  if (path.startsWith("/magic-link/verify")) return "magic-link";
  if (path.includes("/passkey/verify-authentication")) return "passkey";
  if (path.includes("siwe")) return "siwe";
  if (path.startsWith("/admin/impersonate")) return "admin-impersonation";

  return undefined;
}

/**
 * Persist one immutable audit row per created session. Login history must not
 * make authentication itself fail, so insertion errors are only logged.
 */
export async function recordUserAuthEvent(
  database: Database,
  session: SessionForAuthEvent,
  context: AuthEndpointContext | undefined | null,
) {
  try {
    await database.insert(UserAuthEvent).values({
      userId: session.userId,
      sessionId: session.id,
      method: resolveLoginMethod(context),
      ipAddress: present(session.ipAddress),
      userAgent: present(session.userAgent),
      city: present(session.city),
      region: present(session.region),
      country: present(session.country),
      timezone: present(session.timezone),
      latitude: present(session.latitude),
      longitude: present(session.longitude),
      locale: present(session.locale),
      impersonatedBy: present(session.impersonatedBy),
      createdAt: session.createdAt,
    });
  } catch (error) {
    logger.error("auth.login_event_failed", error, { userId: session.userId });
  }
}
