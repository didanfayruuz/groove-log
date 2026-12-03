import { pgTable, pgEnum, uuid, varchar, integer, unique, index } from "drizzle-orm/pg-core";
import { albums } from "./albums";

export const releaseFormat = pgEnum("release_format", ["Vinyl", "CD", "Cassette", "Digital"]);

export const releases = pgTable(
  "releases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mbid: uuid("mbid").notNull().unique(),
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    releaseDate: varchar("release_date", { length: 10 }),
    country: varchar("country", { length: 10 }),
    barcode: varchar("barcode", { length: 50 }),
    format: varchar("format", { length: 50 }),
  },
  (t) => [index("releases_album_idx").on(t.albumId)]
);

export const releaseMedia = pgTable(
  "release_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    releaseId: uuid("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    format: varchar("format", { length: 100 }),
    trackCount: integer("track_count").notNull().default(0),
  },
  (t) => [unique("release_media_release_pos_uq").on(t.releaseId, t.position)]
);

export const releaseLabels = pgTable(
  "release_labels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    releaseId: uuid("release_id")
      .notNull()
      .references(() => releases.id, { onDelete: "cascade" }),
    labelName: varchar("label_name", { length: 255 }).notNull(),
    catalogNumber: varchar("catalog_number", { length: 100 }),
  },
  (t) => [index("release_labels_release_idx").on(t.releaseId)]
);
