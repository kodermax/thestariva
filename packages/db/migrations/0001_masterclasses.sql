-- Hand-edited for idempotency (the db:baseline adoption flow replays this on
-- databases where the objects already exist): type/constraint creation is
-- wrapped in duplicate_object-tolerant blocks, tables use IF NOT EXISTS.
DO $$ BEGIN
	CREATE TYPE "public"."lesson_video_status" AS ENUM('none', 'uploading', 'processing', 'ready', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	CREATE TYPE "public"."masterclass_status" AS ENUM('draft', 'published');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"masterclass_id" uuid NOT NULL,
	"title" varchar(256) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"video_status" "lesson_video_status" DEFAULT 'none' NOT NULL,
	"video_source_key" varchar(512),
	"hls_key" varchar(512),
	"duration_sec" integer,
	"file_size_bytes" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "masterclasses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(256) NOT NULL,
	"title" varchar(256) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"cover_key" varchar(512),
	"status" "masterclass_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	CONSTRAINT "masterclasses_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "lessons" ADD CONSTRAINT "lessons_masterclass_id_masterclasses_id_fk" FOREIGN KEY ("masterclass_id") REFERENCES "public"."masterclasses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
