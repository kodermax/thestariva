import { sql } from "drizzle-orm";
import { pgTable, uniqueIndex } from "drizzle-orm/pg-core";

import { user } from "../auth/user";
import { Masterclass } from "./masterclass";

/**
 * One purchase of a paid post on Boosty, mirrored from the
 * `/v1/blog/<blog>/sales/post/` endpoint. Boosty does not expose a sale id,
 * so the natural key is (boostyUserId, boostyPostId, soldAt) — the unique
 * index doubles as the dedupe guard of the sync job.
 */
export const BoostySale = pgTable(
  "boosty_sales",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    /** Numeric Boosty user id of the buyer. */
    boostyUserId: t.bigint({ mode: "number" }).notNull(),
    /** UUID of the Boosty post that was bought. */
    boostyPostId: t.uuid().notNull(),
    buyerEmail: t.varchar({ length: 320 }).notNull(),
    buyerName: t.varchar({ length: 256 }).notNull().default(""),
    /** Paid amount in RUB as reported by Boosty (numeric string in TS). */
    amountRub: t.numeric({ precision: 12, scale: 2 }).notNull(),
    /** Purchase moment reported by Boosty. */
    soldAt: t.timestamp({ mode: "date", withTimezone: true }).notNull(),
    createdAt: t.timestamp().defaultNow().notNull(),
  }),
  (t) => [
    uniqueIndex("boosty_sales_natural_key").on(
      t.boostyUserId,
      t.boostyPostId,
      t.soldAt,
    ),
  ],
);

/**
 * One-time activation code unlocking a masterclass for a student.
 * Rows are created by the Boosty sales sync; `redeemedAt` /
 * `redeemedByUserId` stay null until the student activates the code
 * (the redeem flow itself is not implemented yet).
 */
export const ActivationCode = pgTable(
  "activation_codes",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    /** Human-friendly one-time code, e.g. `K7PX-9M2W`. */
    code: t.varchar({ length: 16 }).notNull().unique(),
    masterclassId: t
      .uuid()
      .notNull()
      .references(() => Masterclass.id, { onDelete: "cascade" }),
    /** Email the code was issued to (the Boosty buyer). */
    email: t.varchar({ length: 320 }).notNull(),
    boostySaleId: t.uuid().references(() => BoostySale.id, {
      onDelete: "set null",
    }),
    /** Set once the activation email has actually been sent. */
    sentAt: t.timestamp({ mode: "date", withTimezone: true }),
    redeemedAt: t.timestamp({ mode: "date", withTimezone: true }),
    redeemedByUserId: t.text().references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t
      .timestamp({ mode: "date", withTimezone: true })
      .$onUpdateFn(() => sql`now()`),
  }),
  (t) => [
    // One activation code per Boosty sale — closes the race between two
    // concurrent syncs inserting parallel codes for the same purchase.
    uniqueIndex("activation_codes_boosty_sale_unique").on(t.boostySaleId),
  ],
);
