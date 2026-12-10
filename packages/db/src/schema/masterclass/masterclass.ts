import { sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const masterclassStatus = pgEnum("masterclass_status", [
  "draft",
  "published",
]);

export const masterclassCategory = pgEnum("masterclass_category", [
  "clothing",
  "interior",
  "accessories",
  "decor",
  "other",
]);

export const masterclassLevel = pgEnum("masterclass_level", [
  "beginner",
  "intermediate",
  "advanced",
]);

/**
 * Translatable text of a masterclass in one non-default locale. The default
 * locale (English) lives in the base columns; every field here is optional
 * so a translation can be partial — missing fields fall back to English.
 */
export interface MasterclassTranslation {
  title?: string;
  subtitle?: string;
  description?: string;
  whatYouLearn?: string[];
  materials?: string[];
  briefHowTo?: string;
  briefOutro?: string;
}

/**
 * Per-locale translations keyed by locale code. Keep the keys in sync with
 * the non-default locales of `apps/admin/src/i18n/routing.ts`.
 */
export type MasterclassTranslations = Partial<
  Record<"fr" | "es" | "ru" | "de", MasterclassTranslation>
>;

export const masterclassTranslationSchema = z.object({
  title: z.string().max(256).optional(),
  subtitle: z.string().max(512).optional(),
  description: z.string().max(10000).optional(),
  whatYouLearn: z.array(z.string().max(500)).max(50).optional(),
  materials: z.array(z.string().max(500)).max(100).optional(),
  briefHowTo: z.string().max(10000).optional(),
  briefOutro: z.string().max(10000).optional(),
});

export const masterclassTranslationsSchema = z.object({
  fr: masterclassTranslationSchema.optional(),
  es: masterclassTranslationSchema.optional(),
  ru: masterclassTranslationSchema.optional(),
  de: masterclassTranslationSchema.optional(),
});

export interface MaterialFile {
  key: string;
  label: string;
}

export const materialFileSchema = z.object({
  key: z.string().max(512),
  label: z.string().max(256),
});

export const Masterclass = pgTable("masterclasses", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  slug: t.varchar({ length: 256 }).notNull().unique(),
  /** English (default locale) content — other languages live in `translations`. */
  title: t.varchar({ length: 256 }).notNull(),
  subtitle: t.varchar({ length: 512 }).notNull().default(""),
  description: t.text().notNull().default(""),
  /** Storage object key of the cover image. */
  coverKey: t.varchar({ length: 512 }),
  /**
   * Absolute public URL of the cover image. New images live in Vercel Blob;
   * rows imported before the media migration may still point at the legacy CDN.
   */
  coverUrl: t.varchar({ length: 512 }),
  status: masterclassStatus().notNull().default("draft"),
  category: masterclassCategory().notNull().default("other"),
  level: masterclassLevel().notNull().default("beginner"),
  /** Price in minor units (cents) of `currency`; 0 means free. */
  priceCents: t.integer().notNull().default(0),
  /** ISO 4217 currency code for `priceCents`. */
  currency: t.varchar({ length: 3 }).notNull().default("USD"),
  featured: t.boolean().notNull().default(false),
  sortOrder: t.integer().notNull().default(0),
  /** What students learn — English bullet list, translated in `translations`. */
  whatYouLearn: t.jsonb().$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  /** Required materials — English bullet list, translated in `translations`. */
  materials: t.jsonb().$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  /** Downloadable material files (keys in object storage). */
  materialFiles: t
    .jsonb()
    .$type<MaterialFile[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  /** How-to-weave instructions shown to enrolled students (English). */
  briefHowTo: t.text().notNull().default(""),
  briefOutro: t.text().notNull().default(""),
  briefImageUrl: t.varchar({ length: 512 }),
  /** Public release moment for announced masterclasses. */
  releaseAt: t.timestamp({ mode: "date", withTimezone: true }),
  /** Boosty checkout/post URL where students buy access. */
  boostyUrl: t.varchar({ length: 512 }),
  supportChatUrl: t.varchar({ length: 512 }),
  translations: t
    .jsonb()
    .$type<MasterclassTranslations>()
    .notNull()
    .default(sql`'{}'::jsonb`),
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
  subtitle: z.string().max(512).optional(),
  description: z.string().max(10000).optional(),
  coverKey: z.string().max(512).optional(),
  coverUrl: z.string().max(512).optional(),
  boostyUrl: z
    .url()
    .max(512)
    .refine(
      (value) => value.startsWith("https://"),
      "Ссылка должна начинаться с https://",
    )
    .nullable()
    .optional(),
  whatYouLearn: z.array(z.string().max(500)).max(50).optional(),
  materials: z.array(z.string().max(500)).max(100).optional(),
  materialFiles: z.array(materialFileSchema).max(50).optional(),
  translations: masterclassTranslationsSchema.optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateMasterclassSchema = CreateMasterclassSchema.partial();
