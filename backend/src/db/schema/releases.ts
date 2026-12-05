import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  integer,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core";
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
    format: varchar("format", { length: 100 }),
    formatFamily: varchar("format_family", { length: 20 }),
    status: varchar("status", { length: 30 }),
    trackCount: integer("track_count"),
    enrichedAt: timestamp("enriched_at", { withTimezone: true }),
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
    title: varchar("title", { length: 255 }),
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
  (t) => [
    index("release_labels_release_idx").on(t.releaseId),
    unique("release_labels_release_name_cat_uq")
      .on(t.releaseId, t.labelName, t.catalogNumber)
      .nullsNotDistinct(),
  ]
);

export const tracks = pgTable(
  "tracks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    releaseMediaId: uuid("release_media_id")
      .notNull()
      .references(() => releaseMedia.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    number: varchar("number", { length: 20 }),
    title: varchar("title", { length: 500 }).notNull(),
    lengthMs: integer("length_ms"),
    recordingMbid: uuid("recording_mbid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("tracks_media_pos_uq").on(t.releaseMediaId, t.position)]
);