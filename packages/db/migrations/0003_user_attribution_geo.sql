CREATE TABLE "user_attributions" (
	"user_id" text PRIMARY KEY NOT NULL,
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_seen_at" timestamp DEFAULT now() NOT NULL,
	"first_ip_address" text,
	"last_ip_address" text,
	"first_city" text,
	"last_city" text,
	"first_region" text,
	"last_region" text,
	"first_country" text,
	"last_country" text,
	"first_user_agent" text,
	"last_user_agent" text,
	"first_landing_page" text,
	"last_landing_page" text,
	"first_referrer" text,
	"last_referrer" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_term" text,
	"utm_content" text,
	"gclid" text,
	"yclid" text,
	"fbclid" text,
	"msclkid" text,
	"ttclid" text,
	"client_timezone" text,
	"client_locale" text,
	"screen_width" integer,
	"screen_height" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "region" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "timezone" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "latitude" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "longitude" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "locale" text;--> statement-breakpoint
ALTER TABLE "user_attributions" ADD CONSTRAINT "user_attributions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;