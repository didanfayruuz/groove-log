import { and, asc, desc, eq, gt, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  albumArtists, albumGenres, albums, artists, externalApiCache, genres, releases, reviews,
} from "../../db/schema";
import { AppError } from "../../middleware/error";
import { upsertAlbumDetail, upsertReleaseGroups } from "./albums.sync";
import { lookupReleaseGroup, searchReleaseGroups } from "./musicbrainz.client";
import type { ListQuery } from "./albums.validators";

const SEARCH_TTL_MS = 24 * 60 * 60 * 1000; // cache pencarian 24 jam
const DETAIL_TTL_MS = 30 * 24 * 60 * 60 * 1000; // detail dianggap segar 30 hari

export type ExternalStatus = "skipped" | "cached" | "fresh" | "unavailable";

// Request yang sama dan bersamaan cukup memanggil MusicBrainz sekali
const inflight = new Map<string, Promise<unknown>>();
function dedupe<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;
  const p = fn().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

const likePattern = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;
const prefixPattern = (s: string) => `${s.replace(/[\\%_]/g, "\\$&")}%`;
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

const albumColumns = {
  id: albums.id,
  mbid: albums.mbid,
  title: albums.title,
  primaryType: albums.primaryType,
  firstReleaseDate: albums.firstReleaseDate,
  releaseYear: albums.releaseYear,
  coverUrl: albums.coverUrl,
};

// ---------- sinkron pencarian ke MusicBrainz ----------
async function syncSearch(q: string): Promise<ExternalStatus> {
  const key = `mb:rg-search:${normalize(q)}`;
  return dedupe(key, async () => {
    const [hit] = await db
      .select({ id: externalApiCache.id })
      .from(externalApiCache)
      .where(and(eq(externalApiCache.key, key), gt(externalApiCache.expiresAt, new Date())))
      .limit(1);
    if (hit) return "cached" as const;

    try {
      const res = await searchReleaseGroups(q, 25, 0);
      const items = res["release-groups"] ?? [];
      await upsertReleaseGroups(items);

      const payload = { total: res.count, stored: items.length };
      const expiresAt = new Date(Date.now() + SEARCH_TTL_MS);
      await db
        .insert(externalApiCache)
        .values({ key, payload, expiresAt })
        .onConflictDoUpdate({ target: externalApiCache.key, set: { payload, expiresAt } });
      return "fresh" as const;
    } catch (err) {
      // MusicBrainz mati: katalog lokal tetap melayani (PRD bagian 8)
      console.error("[musicbrainz] search gagal:", err);
      return "unavailable" as const;
    }
  });
}

// ---------- lengkapi artis, genre, rating ----------
async function attachMeta(rows: { id: string }[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [artistRows, genreRows, ratingRows] = await Promise.all([
    db
      .select({ albumId: albumArtists.albumId, id: artists.id, name: artists.name })
      .from(albumArtists)
      .innerJoin(artists, eq(artists.id, albumArtists.artistId))
      .where(inArray(albumArtists.albumId, ids))
      .orderBy(asc(albumArtists.position)),
    db
      .select({ albumId: albumGenres.albumId, name: genres.name })
      .from(albumGenres)
      .innerJoin(genres, eq(genres.id, albumGenres.genreId))
      .where(inArray(albumGenres.albumId, ids)),
    // rata-rata hanya dari review published + public (PRD bagian 4.4)
    db
      .select({
        albumId: reviews.albumId,
        avg: sql<string | null>`round(avg(${reviews.rating}), 2)`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(
        and(
          inArray(reviews.albumId, ids),
          eq(reviews.moderationStatus, "published"),
          eq(reviews.visibility, "public")
        )
      )
      .groupBy(reviews.albumId),
  ]);

  const artistMap = new Map<string, { id: string; name: string }[]>();
  for (const a of artistRows) {
    const list = artistMap.get(a.albumId) ?? [];
    list.push({ id: a.id, name: a.name });
    artistMap.set(a.albumId, list);
  }
  const genreMap = new Map<string, string[]>();
  for (const g of genreRows) {
    const list = genreMap.get(g.albumId) ?? [];
    list.push(g.name);
    genreMap.set(g.albumId, list);
  }
  const ratingMap = new Map(ratingRows.map((r) => [r.albumId, r]));

  return rows.map((row) => {
    const rating = ratingMap.get(row.id);
    return {
      ...row,
      artists: artistMap.get(row.id) ?? [],
      genres: genreMap.get(row.id) ?? [],
      averageRating: rating?.avg != null ? Number(rating.avg) : null,
      reviewCount: rating?.count ?? 0,
    };
  });
}

// ---------- GET /albums ----------
export async function listAlbums(input: ListQuery) {
  const q = input.q || undefined;

  // Hanya halaman 1 yang memicu sinkron. Halaman berikutnya membaca DB lokal.
  const external: ExternalStatus = q && q.length >= 2 && input.page === 1 ? await syncSearch(q) : "skipped";

  const conditions: SQL[] = [];

  if (q) {
    const p = likePattern(q);
    conditions.push(sql`(
      ${albums.title} ilike ${p}
      or exists (
        select 1 from ${albumArtists} aa
        join ${artists} a on a.id = aa.artist_id
        where aa.album_id = ${albums.id} and a.name ilike ${p}
      )
    )`);
  }
  if (input.genre) {
    conditions.push(sql`exists (
      select 1 from ${albumGenres} ag
      join ${genres} g on g.id = ag.genre_id
      where ag.album_id = ${albums.id} and lower(g.name) = ${input.genre}
    )`);
  }
  if (input.year) conditions.push(eq(albums.releaseYear, input.year));

  const where = conditions.length ? and(...conditions) : undefined;

  const newestFirst = [
    sql`${albums.releaseYear} desc nulls last`,
    sql`${albums.firstReleaseDate} desc nulls last`,
    asc(albums.title),
  ];

  const oldestFirst = [
    sql`${albums.releaseYear} asc nulls last`,
    sql`${albums.firstReleaseDate} asc nulls last`,
    asc(albums.title),
  ];

  let order: SQL[];
  if (input.sort === "title") {
    order = [asc(albums.title)];
  } else if (input.sort === "oldest") {
    order = oldestFirst;
  } else if (input.sort === "rating") {
    order = [
      sql`(
        select avg(r.rating) from ${reviews} r
        where r.album_id = ${albums.id}
          and r.moderation_status = 'published'
          and r.visibility = 'public'
      ) desc nulls last`,
      ...newestFirst,
    ];
  } else if (input.sort === "newest" || !q) {
    order = newestFirst;
  } else {
    // relevance: judul persis, lalu judul diawali kata kunci, lalu terbaru
    order = [
      sql`(lower(${albums.title}) = lower(${q})) desc`,
      sql`(${albums.title} ilike ${prefixPattern(q)}) desc`,
      ...newestFirst,
    ];
  }

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(albumColumns)
      .from(albums)
      .where(where)
      .orderBy(...order, asc(albums.id)) // id = pemecah seri, supaya pagination stabil
      .limit(input.limit)
      .offset((input.page - 1) * input.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(albums).where(where),
  ]);

  return {
    items: await attachMeta(rows),
    meta: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / input.limit)),
      external,
    },
  };
}

// ---------- GET /albums/:id ----------
const isStale = (d: Date | null) => !d || Date.now() - d.getTime() > DETAIL_TTL_MS;

export async function getAlbumDetail(id: string) {
  const [base] = await db
    .select({ id: albums.id, mbid: albums.mbid, detailSyncedAt: albums.detailSyncedAt })
    .from(albums)
    .where(eq(albums.id, id))
    .limit(1);
  if (!base) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");

  if (base.mbid && isStale(base.detailSyncedAt)) {
    const mbid = base.mbid;
    await dedupe(`mb:rg-detail:${mbid}`, async () => {
      try {
        await upsertAlbumDetail(await lookupReleaseGroup(mbid));
      } catch (err) {
        console.error("[musicbrainz] detail gagal:", err);
      }
    });
  }

  const [row] = await db.select(albumColumns).from(albums).where(eq(albums.id, id)).limit(1);
  const [album] = await attachMeta([row]);

  const releaseRows = await db
    .select({
      id: releases.id,
      mbid: releases.mbid,
      title: releases.title,
      releaseDate: releases.releaseDate,
      country: releases.country,
      barcode: releases.barcode,
      format: releases.format,
    })
    .from(releases)
    .where(eq(releases.albumId, id))
    .orderBy(sql`${releases.releaseDate} asc nulls last`, asc(releases.title));

  return { ...album, releases: releaseRows };
}

// ---------- GET /genres ----------
export async function listGenres() {
  const albumCount = sql<number>`count(${albumGenres.albumId})::int`;
  return db
    .select({ id: genres.id, name: genres.name, albumCount })
    .from(genres)
    .innerJoin(albumGenres, eq(albumGenres.genreId, genres.id))
    .groupBy(genres.id, genres.name)
    .orderBy(desc(albumCount), asc(genres.name))
    .limit(50);
}

// Dipakai modul lain untuk menempelkan ringkasan album ke datanya
export async function getAlbumSummaries(ids: string[]) {
  const rows = ids.length
    ? await db.select(albumColumns).from(albums).where(inArray(albums.id, ids))
    : [];
  const items = await attachMeta(rows);
  return new Map(items.map((a) => [a.id, a] as const));
}