import { pgTable, pgEnum, uuid, timestamp, unique, index } from "drizzle-orm/pg-core";
import { users } from "./users";
import { albums } from "./albums";
import { releases } from "./releases";

export const collectionStatus = pgEnum("collection_status", ["owned", "listened"]);

export const collections = pgTable(
  "collections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    releaseId: uuid("release_id").references(() => releases.id, { onDelete: "set null" }),
    status: collectionStatus("status").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("collections_user_album_status_uq").on(t.userId, t.albumId, t.releaseId).nullsNotDistinct(),
    index("collections_user_idx").on(t.userId),
  ]
);

export const wishlists = pgTable(
  "wishlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("wishlists_user_album_uq").on(t.userId, t.albumId)]
);
