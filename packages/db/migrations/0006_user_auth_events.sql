CREATE TABLE "user_auth_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"session_id" text,
	"method" text,
	"ip_address" text,
	"user_agent" text,
	"city" text,
	"region" text,
	"country" text,
	"timezone" text,
	"latitude" text,
	"longitude" text,
	"locale" text,
	"impersonated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_auth_events_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
ALTER TABLE "user_auth_events" ADD CONSTRAINT "user_auth_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_auth_events_user_created_idx" ON "user_auth_events" USING btree ("user_id","created_at");--> statement-breakpoint
INSERT INTO "user_auth_events" (
	"user_id",
	"session_id",
	"ip_address",
	"user_agent",
	"city",
	"region",
	"country",
	"timezone",
	"latitude",
	"longitude",
	"locale",
	"impersonated_by",
	"created_at"
)
SELECT
	"user_id",
	"id",
	NULLIF("ip_address", ''),
	NULLIF("user_agent", ''),
	"city",
	"region",
	"country",
	"timezone",
	"latitude",
	"longitude",
	"locale",
	"impersonated_by",
	"created_at"
FROM "sessions"
ON CONFLICT ("session_id") DO NOTHING;
