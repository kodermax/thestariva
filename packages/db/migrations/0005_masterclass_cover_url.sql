-- Additive transition from `legacy_cover_url` to `cover_url`: keeping the
-- old column lets the previous release keep running while this migration is
-- applied before deploy. Drop `legacy_cover_url` in a later release.
ALTER TABLE "masterclasses" ADD COLUMN "cover_url" varchar(512);--> statement-breakpoint
UPDATE "masterclasses"
SET "cover_url" = "legacy_cover_url"
WHERE "cover_url" IS NULL AND "legacy_cover_url" IS NOT NULL;
