ALTER TABLE "albums" ADD COLUMN "secondary_types" text[];--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "artwork_source" varchar(30);--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "fallback_cover_url" text;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "metadata_source" varchar(20) DEFAULT 'musicbrainz' NOT NULL;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "theaudiodb_album_id" varchar(30);--> statement-breakpoint
CREATE INDEX "album_artists_artist_idx" ON "album_artists" USING btree ("artist_id");