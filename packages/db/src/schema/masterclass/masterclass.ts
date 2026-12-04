import { sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const masterclassStatus = pgEnum("masterclass_status", [
  "draft",
  "published",
]);

export const Masterclass = pgTable("masterclasses", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  slug: t.varchar({ length: 256 }).notNull().unique(),
  title: t.varchar({ length: 256 }).notNull(),
  description: t.text().notNull().default(""),
  /** Storage object key of the cover image. */
  coverKey: t.varchar({ length: 512 }),
  status: masterclassStatus().notNull().default("draft"),
  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t
    .timestamp({ mode: "date", withTimezone: true })
    .$onUpdateFn(() => sql`now()`),
}));

export const CreateMasterclassSchema = createInsertSchema(Masterclass, {
  slug: z
    .string()
    .min(2)
    .max(256)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Только строчные латинские буквы, цифры и дефис",
    ),
  title: z.string().min(1).max(256),
  description: z.string().max(10000).optional(),
  coverKey: z.string().max(512).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateMasterclassSchema = CreateMasterclassSchema.partial();
