import { eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { albumArtists, albumGenres, albums, artists, genres, releases } from "../../db/schema";
import type { MbReleaseGroup } from "./musicbrainz.client";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const coverUrlFor = (mbid: string) =>
  `https://coverartarchive.org/release-group/${mbid}/front-500`;

// MB memberi "1997", "1997-05", atau "1997-05-21". Selain itu dianggap kosong.
const cleanDate = (d?: string | null) =>
  d && /^\d{4}(-\d{2}){0,2}$/.test(d) ? d : null;

const yearOf = (d: string | null) => (d ? Number(d.slice(0, 4)) : null);

// Genre resmi dulu. Kalau kosong, pakai tag. Ambil 3 teratas.
function pickGenreNames(rg: MbReleaseGroup): string[] {
  const source = rg.genres?.length ? rg.genres : rg.tags ?? [];
  const names = [...source]
    .filter((t) => t.count >= 1)
    .sort((a, b) => b.count - a.count)
    .map((t) => t.name.trim().toLowerCase())
    .filter((n) => n.length > 0 && n.length <= 80);
  return [...new Set(names)].slice(0, 3);
}

async function upsertOne(tx: Tx, rg: MbReleaseGroup): Promise<string> {
  const firstReleaseDate = cleanDate(rg["first-release-date"]);
  const base = {
    title: rg.title,
    primaryType: rg["primary-type"] ?? null,
    firstReleaseDate,
    releaseYear: yearOf(firstReleaseDate),
    coverUrl: coverUrlFor(rg.id),
  };

  const [album] = await tx
    .insert(albums)
    .values({ mbid: rg.id, ...base })
    .onConflictDoUpdate({ target: albums.mbid, set: { ...base, updatedAt: new Date() } })
    .returning({ id: albums.id });

  // artis
  const credits = (rg["artist-credit"] ?? []).filter((c) => c.artist?.id);
  for (const [i, c] of credits.entries()) {
    const [artist] = await tx
      .insert(artists)
      .values({ mbid: c.artist.id, name: c.artist.name, sortName: c.artist["sort-name"] ?? c.artist.name })
      .onConflictDoUpdate({
        target: artists.mbid,
        set: { name: c.artist.name, sortName: c.artist["sort-name"] ?? c.artist.name },
      })
      .returning({ id: artists.id });

    await tx
      .insert(albumArtists)
      .values({ albumId: album.id, artistId: artist.id, position: i })
      .onConflictDoNothing();
  }

  // genre
  const names = pickGenreNames(rg);
  if (names.length) {
    const genreRows = await tx
      .insert(genres)
      .values(names.map((name) => ({ name })))
      .onConflictDoUpdate({ target: genres.name, set: { name: sql`excluded.name` } })
      .returning({ id: genres.id });

    await tx
      .insert(albumGenres)
      .values(genreRows.map((g) => ({ albumId: album.id, genreId: g.id })))
      .onConflictDoNothing();
  }

  return album.id;
}

// Hasil pencarian: simpan banyak album sekaligus
export async function upsertReleaseGroups(items: MbReleaseGroup[]) {
  if (items.length === 0) return;
  await db.transaction(async (tx) => {
    for (const rg of items) await upsertOne(tx, rg);
  });
}

// Detail album: album + daftar release
export async function upsertAlbumDetail(rg: MbReleaseGroup) {
  await db.transaction(async (tx) => {
    const albumId = await upsertOne(tx, rg);

    const rels = rg.releases ?? [];
    if (rels.length) {
      await tx
        .insert(releases)
        .values(
          rels.map((r) => ({
            mbid: r.id,
            albumId,
            title: r.title,
            releaseDate: cleanDate(r.date),
            country: r.country ?? null,
            barcode: r.barcode || null,
          }))
        )
        .onConflictDoUpdate({
          target: releases.mbid,
          set: {
            title: sql`excluded.title`,
            releaseDate: sql`excluded.release_date`,
            country: sql`excluded.country`,
            barcode: sql`excluded.barcode`,
          },
        });
    }

    await tx.update(albums).set({ detailSyncedAt: new Date() }).where(eq(albums.id, albumId));
  });
}