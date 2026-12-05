CREATE TYPE "public"."masterclass_category" AS ENUM('clothing', 'interior', 'accessories', 'decor', 'other');--> statement-breakpoint
CREATE TYPE "public"."masterclass_level" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "free" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "legacy_video_key" varchar(512);--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "translations" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "subtitle" varchar(512) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "legacy_cover_url" varchar(512);--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "category" "masterclass_category" DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "level" "masterclass_level" DEFAULT 'beginner' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "price_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "currency" varchar(3) DEFAULT 'USD' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "what_you_learn" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "materials" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "material_files" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "brief_how_to" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "brief_outro" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "brief_image_url" varchar(512);--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "release_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "support_chat_url" varchar(512);--> statement-breakpoint
ALTER TABLE "masterclasses" ADD COLUMN "translations" jsonb DEFAULT '{}'::jsonb NOT NULL;