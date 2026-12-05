CREATE TABLE "tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"release_media_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"number" varchar(20),
	"title" varchar(500) NOT NULL,
	"length_ms" integer,
	"recording_mbid" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tracks_media_pos_uq" UNIQUE("release_media_id","position")
);
--> statement-breakpoint
ALTER TABLE "releases" ALTER COLUMN "format" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "format_families" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "enriched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "representative_release_id" uuid;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "enrichment_truncated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "release_media" ADD COLUMN "title" varchar(255);--> statement-breakpoint
ALTER TABLE "releases" ADD COLUMN "format_family" varchar(20);--> statement-breakpoint
ALTER TABLE "releases" ADD COLUMN "status" varchar(30);--> statement-breakpoint
ALTER TABLE "releases" ADD COLUMN "track_count" integer;--> statement-breakpoint
ALTER TABLE "releases" ADD COLUMN "enriched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tracks" ADD CONSTRAINT "tracks_release_media_id_release_media_id_fk" FOREIGN KEY ("release_media_id") REFERENCES "public"."release_media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "albums" ADD CONSTRAINT "albums_representative_release_id_releases_id_fk" FOREIGN KEY ("representative_release_id") REFERENCES "public"."releases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "albums_format_families_gin_idx" ON "albums" USING gin ("format_families");--> statement-breakpoint
ALTER TABLE "release_labels" ADD CONSTRAINT "release_labels_release_name_cat_uq" UNIQUE NULLS NOT DISTINCT("release_id","label_name","catalog_number");