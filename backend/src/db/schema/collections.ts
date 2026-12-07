import { pgTable, pgEnum, uuid, timestamp, varchar, unique, index } from "drizzle-orm/pg-core";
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
    note: varchar("note", { length: 500 }),
  },
  (t) => [
    unique("collections_user_album_release_uq")
      .on(t.userId, t.albumId, t.releaseId)
      .nullsNotDistinct(),
    index("collections_user_status_idx").on(t.userId, t.status),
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
