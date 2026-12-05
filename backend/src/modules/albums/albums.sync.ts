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

async function upsertOne(
  tx: Tx,
  rg: MbReleaseGroup,
  opts: { fallbackArtist?: { id: string; name: string } } = {}
): Promise<string> {
  const firstReleaseDate = cleanDate(rg["first-release-date"]);
  const base = {
    title: rg.title,
    primaryType: rg["primary-type"] ?? null,
    // Field ini hilang dari respons MB bila kosong, jadi hilang = [] (sudah diklasifikasi).
    secondaryTypes: rg["secondary-types"] ?? [],
    firstReleaseDate,
    releaseYear: yearOf(firstReleaseDate),
    coverUrl: coverUrlFor(rg.id),
    artworkSource: "cover-art-archive",
    metadataSource: "musicbrainz",
  };

  const [album] = await tx
    .insert(albums)
    .values({ mbid: rg.id, ...base })
    .onConflictDoUpdate({
      target: albums.mbid,
      // Jangan timpa nilai yang sudah ada dengan null/kosong.
      set: {
        title: base.title,
        primaryType: sql`coalesce(excluded.primary_type, ${albums.primaryType})`,
        secondaryTypes: base.secondaryTypes,
        firstReleaseDate: sql`coalesce(excluded.first_release_date, ${albums.firstReleaseDate})`,
        releaseYear: sql`coalesce(excluded.release_year, ${albums.releaseYear})`,
        coverUrl: sql`coalesce(${albums.coverUrl}, excluded.cover_url)`,
        artworkSource: sql`coalesce(${albums.artworkSource}, excluded.artwork_source)`,
        metadataSource: sql`case when ${albums.metadataSource} = 'merged' then 'merged' else excluded.metadata_source end`,
        updatedAt: new Date(),
      },
    })
    .returning({ id: albums.id });

  // artis. Hasil browse bisa tanpa credit: pakai artis yang sudah di-resolve.
  let credits = (rg["artist-credit"] ?? []).filter((c) => c.artist?.id);
  if (credits.length === 0 && opts.fallbackArtist) {
    credits = [
      {
        name: opts.fallbackArtist.name,
        artist: { id: opts.fallbackArtist.id, name: opts.fallbackArtist.name },
      },
    ];
  }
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
export async function upsertReleaseGroups(
  items: MbReleaseGroup[],
  opts: { fallbackArtist?: { id: string; name: string } } = {}
) {
  if (items.length === 0) return;
  await db.transaction(async (tx) => {
    for (const rg of items) await upsertOne(tx, rg, opts);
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