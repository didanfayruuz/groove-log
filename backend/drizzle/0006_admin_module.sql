DROP INDEX "moderation_logs_target_idx";--> statement-breakpoint
DROP INDEX "moderation_logs_admin_idx";--> statement-breakpoint
ALTER TABLE "albums" ALTER COLUMN "mbid" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "artists" ALTER COLUMN "mbid" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "moderation_logs" ALTER COLUMN "reason" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE INDEX "users_status_idx" ON "users" USING btree ("status");--> statement-breakpoint
CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "albums_created_at_idx" ON "albums" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "artists_name_idx" ON "artists" USING btree ("name");--> statement-breakpoint
CREATE INDEX "reviews_mod_status_created_idx" ON "reviews" USING btree ("moderation_status","created_at");--> statement-breakpoint
CREATE INDEX "moderation_logs_created_at_idx" ON "moderation_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "moderation_logs_action_idx" ON "moderation_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "moderation_logs_target_idx" ON "moderation_logs" USING btree ("target_type","target_id","created_at");--> statement-breakpoint
CREATE INDEX "moderation_logs_admin_idx" ON "moderation_logs" USING btree ("admin_id","created_at");