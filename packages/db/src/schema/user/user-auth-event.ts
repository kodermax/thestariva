import { index, pgTable } from "drizzle-orm/pg-core";

import { user } from "../auth/user";

/**
 * Immutable audit trail of sign-ins. Unlike Better Auth sessions, these rows
 * are kept after sign-out, session revocation or expiry, so admins can see
 * when a user authenticated and from which network/device.
 */
export const UserAuthEvent = pgTable(
  "user_auth_events",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Better Auth session id, stored without a FK so history survives revocation. */
    sessionId: t.text().unique("user_auth_events_session_id_unique"),
    /** Sign-in method/provider resolved from the auth endpoint (`google`, `email`, …). */
    method: t.text(),
    ipAddress: t.text(),
    userAgent: t.text(),
    city: t.text(),
    region: t.text(),
    country: t.text(),
    timezone: t.text(),
    latitude: t.text(),
    longitude: t.text(),
    locale: t.text(),
    impersonatedBy: t.text(),
    createdAt: t.timestamp().defaultNow().notNull(),
  }),
  (t) => [index("user_auth_events_user_created_idx").on(t.userId, t.createdAt)],
);
