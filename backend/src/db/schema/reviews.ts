import { sql } from "drizzle-orm";
import { pgTable, pgEnum, uuid, numeric, varchar, timestamp, unique, check, index } from "drizzle-orm/pg-core";
import { users, visibility } from "./users";
import { albums } from "./albums";

export const moderationStatus = pgEnum("moderation_status", ["published", "hidden"]);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    albumId: uuid("album_id").notNull().references(() => albums.id, { onDelete: "cascade" }),
    rating: numeric("rating", { precision: 2, scale: 1 }).notNull(),
    body: varchar("body", { length: 2000 }),
    visibility: visibility("visibility").notNull().default("public"),
    moderationStatus: moderationStatus("moderation_status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("reviews_user_album_uq").on(t.userId, t.albumId),
    check("reviews_rating_chk", sql`${t.rating} >= 0.5 AND ${t.rating} <= 5 AND (${t.rating} * 2) = floor(${t.rating} * 2)`),
    index("reviews_album_idx").on(t.albumId),
    index("reviews_mod_status_created_idx").on(t.moderationStatus, t.createdAt),
  ]
);