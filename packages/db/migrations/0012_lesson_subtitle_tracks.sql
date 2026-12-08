CREATE TYPE "public"."lesson_subtitle_track_status" AS ENUM('uploading', 'processing', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "lesson_subtitle_tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"language" varchar(32) NOT NULL,
	"source_key" varchar(512) NOT NULL,
	"vtt_key" varchar(512),
	"video_version" uuid NOT NULL,
	"status" "lesson_subtitle_track_status" DEFAULT 'uploading' NOT NULL,
	"error" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "lesson_subtitle_tracks" ADD CONSTRAINT "lesson_subtitle_tracks_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_subtitle_tracks_lesson_language_version_unique" ON "lesson_subtitle_tracks" USING btree ("lesson_id","language","video_version");