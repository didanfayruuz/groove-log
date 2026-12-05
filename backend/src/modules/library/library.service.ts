import { and, asc, desc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  albumArtists, albums, artists, collections, releases, reviews, wishlists,
} from "../../db/schema";
import { isUniqueViolation } from "../../lib/db-errors";
import { AppError } from "../../middleware/error";
import { getAlbumSummaries } from "../albums/albums.service";
import { countryLabel } from "../albums/enrichment/enrichment.logic";
import type {
  AddCollectionInput, CollectionQuery, UpdateCollectionInput, WishlistQuery,
} from "./library.validators";

const likePattern = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

const pageMeta = (page: number, limit: number, total: number) => ({
  page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)),
});

// Pencarian di library: judul atau nama artis. Butuh tabel albums yang di-join.
function searchCondition(q: string): SQL {
  const p = likePattern(q);
  return sql`(
    ${albums.title} ilike ${p}
    or exists (
      select 1 from ${albumArtists} aa
      join ${artists} a on a.id = aa.artist_id
      where aa.album_id = ${albums.id} and a.name ilike ${p}
    )
  )`;
}

async function assertAlbumExists(albumId: string) {
  const [row] = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, albumId)).limit(1);
  if (!row) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");
}

async function assertReleaseBelongs(releaseId: string, albumId: string) {
  const [row] = await db
    .select({ id: releases.id })
    .from(releases)
    .where(and(eq(releases.id, releaseId), eq(releases.albumId, albumId)))
    .limit(1);
  if (!row) throw new AppError(422, "Release bukan milik album ini", "RELEASE_MISMATCH");
}

// ======================= COLLECTION =======================

const collectionColumns = {
  id: collections.id,
  status: collections.status,
  note: collections.note,
  addedAt: collections.addedAt,
  albumId: collections.albumId,
  releaseId: collections.releaseId,
};
type CollectionRow = Pick<
  typeof collections.$inferSelect,
  "id" | "status" | "note" | "addedAt" | "albumId" | "releaseId"
>;

async function loadReleases(ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select({
      id: releases.id,
      title: releases.title,
      format: releases.format,
      formatFamily: releases.formatFamily,
      country: releases.country,
      releaseDate: releases.releaseDate,
    })
    .from(releases)
    .where(inArray(releases.id, ids));
}

async function hydrateCollection(userId: string, rows: CollectionRow[]) {
  if (rows.length === 0) return [];
  const albumIds = [...new Set(rows.map((r) => r.albumId))];
  const releaseIds = [...new Set(rows.flatMap((r) => (r.releaseId ? [r.releaseId] : [])))];

  const [summaries, releaseRows, ratingRows] = await Promise.all([
    getAlbumSummaries(albumIds),
    loadReleases(releaseIds),
    db
      .select({ albumId: reviews.albumId, rating: reviews.rating })
      .from(reviews)
      .where(and(eq(reviews.userId, userId), inArray(reviews.albumId, albumIds))),
  ]);

  const releaseMap = new Map(
    releaseRows.map((r) => [
      r.id,
      { ...r, year: r.releaseDate ? Number(r.releaseDate.slice(0, 4)) : null },
    ])
  );
  const ratingMap = new Map(ratingRows.map((r) => [r.albumId, Number(r.rating)]));

  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    note: r.note,
    addedAt: r.addedAt,
    album: summaries.get(r.albumId) ?? null,
    release: r.releaseId ? releaseMap.get(r.releaseId) ?? null : null,
    myRating: ratingMap.get(r.albumId) ?? null,
  }));
}

async function findOwnedCollection(userId: string, id: string) {
  const [row] = await db
    .select({ id: collections.id, userId: collections.userId, albumId: collections.albumId })
    .from(collections)
    .where(eq(collections.id, id))
    .limit(1);
  if (!row) throw new AppError(404, "Item koleksi tidak ditemukan", "COLLECTION_NOT_FOUND");
  if (row.userId !== userId) throw new AppError(403, "Ini bukan koleksi milikmu", "FORBIDDEN");
  return row;
}

async function getCollectionItem(userId: string, id: string) {
  const rows = await db.select(collectionColumns).from(collections).where(eq(collections.id, id)).limit(1);
  const [item] = await hydrateCollection(userId, rows);
  return item;
}

export async function listCollection(userId: string, q: CollectionQuery) {
  const conditions: SQL[] = [eq(collections.userId, userId)];
  if (q.status !== "all") conditions.push(eq(collections.status, q.status));
  if (q.q) conditions.push(searchCondition(q.q));
  const where = and(...conditions);

  const order =
    q.sort === "title"
      ? [asc(albums.title), asc(collections.id)]
      : [desc(collections.addedAt), asc(collections.id)];

  const [rows, [{ total }], countRows] = await Promise.all([
    db
      .select(collectionColumns)
      .from(collections)
      .innerJoin(albums, eq(albums.id, collections.albumId))
      .where(where)
      .orderBy(...order)
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(collections)
      .innerJoin(albums, eq(albums.id, collections.albumId))
      .where(where),
    // angka tab: tidak ikut filter status maupun search
    db
      .select({ status: collections.status, n: sql<number>`count(*)::int` })
      .from(collections)
      .where(eq(collections.userId, userId))
      .groupBy(collections.status),
  ]);

  const counts = { all: 0, owned: 0, listened: 0 };
  for (const c of countRows) {
    counts.all += c.n;
    if (c.status === "owned") counts.owned = c.n;
    else if (c.status === "listened") counts.listened = c.n;
  }

  return {
    items: await hydrateCollection(userId, rows),
    meta: { ...pageMeta(q.page, q.limit, total), counts },
  };
}

export async function addToCollection(userId: string, input: AddCollectionInput) {
  await assertAlbumExists(input.albumId);
  const releaseId = input.releaseId ?? null;
  if (releaseId) await assertReleaseBelongs(releaseId, input.albumId);

  try {
    const [created] = await db
      .insert(collections)
      .values({
        userId,
        albumId: input.albumId,
        releaseId,
        status: input.status,
        note: input.note ?? null,
      })
      .returning({ id: collections.id });
    return getCollectionItem(userId, created.id);
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    const [existing] = await db
      .select({ id: collections.id })
      .from(collections)
      .where(
        and(
          eq(collections.userId, userId),
          eq(collections.albumId, input.albumId),
          releaseId ? eq(collections.releaseId, releaseId) : isNull(collections.releaseId)
        )
      )
      .limit(1);
    throw new AppError(
      409,
      "Album/edisi ini sudah ada di koleksimu. Ubah statusnya lewat edit.",
      "COLLECTION_EXISTS",
      existing ? { id: existing.id } : undefined
    );
  }
}

export async function updateCollection(userId: string, id: string, input: UpdateCollectionInput) {
  const owned = await findOwnedCollection(userId, id);

  const patch: Partial<typeof collections.$inferInsert> = {};
  if (input.status !== undefined) patch.status = input.status;
  if (input.note !== undefined) patch.note = input.note;
  if (input.releaseId !== undefined) {
    if (input.releaseId) await assertReleaseBelongs(input.releaseId, owned.albumId);
    patch.releaseId = input.releaseId;
  }

  try {
    await db
      .update(collections)
      .set(patch)
      .where(and(eq(collections.id, id), eq(collections.userId, userId)));
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, "Edisi itu sudah ada di koleksimu", "COLLECTION_EXISTS");
    }
    throw err;
  }
  return getCollectionItem(userId, id);
}

export async function removeFromCollection(userId: string, id: string) {
  await findOwnedCollection(userId, id);
  await db.delete(collections).where(and(eq(collections.id, id), eq(collections.userId, userId)));
  return { deleted: true };
}

// ======================= WISHLIST =======================

async function hydrateWishlist(rows: { id: string; albumId: string; addedAt: Date }[]) {
  if (rows.length === 0) return [];
  const summaries = await getAlbumSummaries([...new Set(rows.map((r) => r.albumId))]);
  return rows.map((r) => ({ id: r.id, addedAt: r.addedAt, album: summaries.get(r.albumId) ?? null }));
}

const wishlistColumns = {
  id: wishlists.id,
  albumId: wishlists.albumId,
  addedAt: wishlists.addedAt,
};

async function getWishlistItem(id: string) {
  const rows = await db.select(wishlistColumns).from(wishlists).where(eq(wishlists.id, id)).limit(1);
  const [item] = await hydrateWishlist(rows);
  return item;
}

export async function listWishlist(userId: string, q: WishlistQuery) {
  const conditions: SQL[] = [eq(wishlists.userId, userId)];
  if (q.q) conditions.push(searchCondition(q.q));
  const where = and(...conditions);

  const order =
    q.sort === "title"
      ? [asc(albums.title), asc(wishlists.id)]
      : [desc(wishlists.addedAt), asc(wishlists.id)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(wishlistColumns)
      .from(wishlists)
      .innerJoin(albums, eq(albums.id, wishlists.albumId))
      .where(where)
      .orderBy(...order)
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(wishlists)
      .innerJoin(albums, eq(albums.id, wishlists.albumId))
      .where(where),
  ]);

  return { items: await hydrateWishlist(rows), meta: pageMeta(q.page, q.limit, total) };
}

// Idempoten: sudah ada -> kembalikan item yang sama (created: false)
export async function addToWishlist(userId: string, albumId: string) {
  await assertAlbumExists(albumId);

  const [inserted] = await db
    .insert(wishlists)
    .values({ userId, albumId })
    .onConflictDoNothing({ target: [wishlists.userId, wishlists.albumId] })
    .returning({ id: wishlists.id });

  const id =
    inserted?.id ??
    (
      await db
        .select({ id: wishlists.id })
        .from(wishlists)
        .where(and(eq(wishlists.userId, userId), eq(wishlists.albumId, albumId)))
        .limit(1)
    )[0].id;

  return { item: await getWishlistItem(id), created: Boolean(inserted) };
}

export async function removeFromWishlist(userId: string, id: string) {
  const [row] = await db
    .select({ id: wishlists.id, userId: wishlists.userId })
    .from(wishlists)
    .where(eq(wishlists.id, id))
    .limit(1);
  if (!row) throw new AppError(404, "Item wishlist tidak ditemukan", "WISHLIST_NOT_FOUND");
  if (row.userId !== userId) throw new AppError(403, "Ini bukan wishlist milikmu", "FORBIDDEN");

  await db.delete(wishlists).where(and(eq(wishlists.id, id), eq(wishlists.userId, userId)));
  return { deleted: true };
}

// ======================= STATUS PER ALBUM =======================
// Untuk tombol di halaman detail album: sudah di koleksi? sudah di wishlist?
export async function getAlbumLibraryStatus(userId: string, albumId: string) {
  await assertAlbumExists(albumId);
  const [col, wish] = await Promise.all([
    db
      .select({
        id: collections.id,
        status: collections.status,
        releaseId: collections.releaseId,
        note: collections.note,
      })
      .from(collections)
      .where(and(eq(collections.userId, userId), eq(collections.albumId, albumId)))
      .orderBy(asc(collections.addedAt)),
    db
      .select({ id: wishlists.id })
      .from(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.albumId, albumId)))
      .limit(1),
  ]);
  return { collection: col, wishlist: wish[0] ?? null };
}