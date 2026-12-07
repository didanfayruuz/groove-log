import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  primaryKey,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { releases } from "./releases";

export const artists = pgTable(
  "artists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Nullable untuk artis lokal/manual yang ditambahkan lewat Admin Catalog
    mbid: uuid("mbid").unique(),
    name: varchar("name", { length: 255 }).notNull(),
    sortName: varchar("sort_name", { length: 255 }).notNull(),
  },
  (t) => [index("artists_name_idx").on(t.name)]
);

export const albums = pgTable(
  "albums",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Nullable untuk album manual yang ditambahkan lewat Admin Catalog tanpa MBID
    mbid: uuid("mbid").unique(),
    title: varchar("title", { length: 255 }).notNull(),
    primaryType: varchar("primary_type", { length: 30 }),
    // null = belum diklasifikasi (baris lama). [] = diklasifikasi, tanpa secondary type.
    secondaryTypes: text("secondary_types").array(),
    firstReleaseDate: varchar("first_release_date", { length: 10 }),
    releaseYear: integer("release_year"),
    detailSyncedAt: timestamp("detail_synced_at", { withTimezone: true }),
    coverUrl: text("cover_url"),
    artworkSource: varchar("artwork_source", { length: 30 }),
    // URL cadangan (TheAudioDB). Dipakai frontend hanya jika coverUrl gagal dimuat.
    fallbackCoverUrl: text("fallback_cover_url"),
    metadataSource: varchar("metadata_source", { length: 20 }).notNull().default("musicbrainz"),
    theAudioDbAlbumId: varchar("theaudiodb_album_id", { length: 30 }),
    formatFamilies: text("format_families").array().notNull().default(sql`'{}'::text[]`),
    enrichedAt: timestamp("enriched_at", { withTimezone: true }),
    representativeReleaseId: uuid("representative_release_id").references(
      (): AnyPgColumn => releases.id,
      { onDelete: "set null" }
    ),
    enrichmentTruncated: boolean("enrichment_truncated").notNull().default(false),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("albums_title_idx").on(t.title),
    index("albums_release_year_idx").on(t.releaseYear),
    index("albums_created_at_idx").on(t.createdAt),
    index("albums_format_families_gin_idx").using("gin", t.formatFamilies),
  ]
);

export const albumArtists = pgTable(
  "album_artists",
  {
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artists.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.albumId, t.artistId] }),
    index("album_artists_artist_idx").on(t.artistId),
  ]
);

export const genres = pgTable("genres", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
});

export const albumGenres = pgTable(
  "album_genres",
  {
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.albumId, t.genreId] })]
);