CREATE TABLE "card_slug_alias" (
	"slug" text PRIMARY KEY NOT NULL,
	"card_id" text NOT NULL,
	"kind" text DEFAULT 'redirect' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN "draft_version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN "published_data" jsonb;--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN "published_slug" text;--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN "published_draft_version" integer;--> statement-breakpoint
ALTER TABLE "card_slug_alias" ADD CONSTRAINT "card_slug_alias_card_id_card_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."card"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_slug_alias_card_idx" ON "card_slug_alias" USING btree ("card_id");--> statement-breakpoint
CREATE INDEX "card_published_slug_idx" ON "card" USING btree ("published_slug");--> statement-breakpoint
UPDATE "card" SET
  "published_data" = jsonb_build_object(
    'title', "title",
    'eventDate', "event_date",
    'seoDescription', "seo_description",
    'canvasData', "canvas_data",
    'contacts', "contacts",
    'locationAddress', "location_address",
    'mapsLink', "maps_link",
    'musicUrl', "music_url",
    'duitNowQrImage', "duitnow_qr_image",
    'navbarConfig', "navbar_config",
    'rsvpConfig', "rsvp_config"
  ),
  "published_slug" = "slug",
  "published_at" = "updated_at",
  "published_draft_version" = "draft_version"
WHERE "slug" IS NOT NULL;
