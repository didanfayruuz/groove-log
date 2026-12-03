ALTER TABLE "albums" ALTER COLUMN "primary_type" SET DATA TYPE varchar(30);--> statement-breakpoint
ALTER TABLE "albums" ALTER COLUMN "first_release_date" SET DATA TYPE varchar(10);--> statement-breakpoint
ALTER TABLE "releases" ALTER COLUMN "release_date" SET DATA TYPE varchar(10);--> statement-breakpoint
ALTER TABLE "releases" ALTER COLUMN "format" SET DATA TYPE varchar(50);--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "release_year" integer;--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "detail_synced_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "albums_title_idx" ON "albums" USING btree ("title");--> statement-breakpoint
CREATE INDEX "albums_release_year_idx" ON "albums" USING btree ("release_year");