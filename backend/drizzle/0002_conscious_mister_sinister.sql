ALTER TABLE "collections" DROP CONSTRAINT "collections_user_album_status_uq";--> statement-breakpoint
DROP INDEX "collections_user_idx";--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "note" varchar(500);--> statement-breakpoint
CREATE INDEX "collections_user_status_idx" ON "collections" USING btree ("user_id","status");--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_user_album_release_uq" UNIQUE NULLS NOT DISTINCT("user_id","album_id","release_id");