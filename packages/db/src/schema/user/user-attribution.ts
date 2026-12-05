import { sql } from "drizzle-orm";
import { pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

import { user } from "../auth/user";

/**
 * First-touch acquisition data plus the latest technical fingerprint we know
 * about a user. Written only for the authenticated owner by
 * `user.trackAttribution`; admins read it in the user management screens.
 */
export const UserAttribution = pgTable("user_attributions", (t) => ({
  userId: t
    .text()
    .notNull()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  firstSeenAt: t.timestamp().defaultNow().notNull(),
  lastSeenAt: t.timestamp().defaultNow().notNull(),

  firstIpAddress: t.text(),
  lastIpAddress: t.text(),
  firstCity: t.text(),
  lastCity: t.text(),
  firstRegion: t.text(),
  lastRegion: t.text(),
  firstCountry: t.text(),
  lastCountry: t.text(),
  firstUserAgent: t.text(),
  lastUserAgent: t.text(),

  firstLandingPage: t.text(),
  lastLandingPage: t.text(),
  firstReferrer: t.text(),
  lastReferrer: t.text(),

  utmSource: t.text(),
  utmMedium: t.text(),
  utmCampaign: t.text(),
  utmTerm: t.text(),
  utmContent: t.text(),
  gclid: t.text(),
  yclid: t.text(),
  fbclid: t.text(),
  msclkid: t.text(),
  ttclid: t.text(),

  clientTimezone: t.text(),
  clientLocale: t.text(),
  screenWidth: t.integer(),
  screenHeight: t.integer(),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp()
    .defaultNow()
    .notNull()
    .$onUpdateFn(() => sql`now()`),
}));

export const CreateUserAttributionSchema = createInsertSchema(
  UserAttribution,
).omit({
  userId: true,
  firstSeenAt: true,
  lastSeenAt: true,
  firstIpAddress: true,
  lastIpAddress: true,
  firstCity: true,
  lastCity: true,
  firstRegion: true,
  lastRegion: true,
  firstCountry: true,
  lastCountry: true,
  firstUserAgent: true,
  lastUserAgent: true,
  firstLandingPage: true,
  lastLandingPage: true,
  firstReferrer: true,
  lastReferrer: true,
  createdAt: true,
  updatedAt: true,
});
