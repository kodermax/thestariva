CREATE TYPE "public"."lesson_audio_track_status" AS ENUM('uploading', 'processing', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "lesson_audio_tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"language" varchar(32) NOT NULL,
	"source_key" varchar(512) NOT NULL,
	"status" "lesson_audio_track_status" DEFAULT 'uploading' NOT NULL,
	"duration_sec" integer,
	"error" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "media_revision" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "lesson_audio_tracks" ADD CONSTRAINT "lesson_audio_tracks_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_audio_tracks_lesson_language_unique" ON "lesson_audio_tracks" USING btree ("lesson_id","language");