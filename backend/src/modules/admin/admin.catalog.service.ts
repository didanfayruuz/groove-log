import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  albumArtists,
  albumGenres,
  albums,
  artists,
  collections,
  genres,
  moderationLogs,
  releases,
  reviews,
  users,
} from "../../db/schema";
import { isUniqueViolation } from "../../lib/db-errors";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import {
  buildLogMetadata,
  canManageCatalog,
  computeChangedFields,
  deriveReleaseYear,
  type AlbumComparableSnapshot,
} from "./admin.policy";
import type {
  AdminAlbumsQuery,
  AdminOptionSearchQuery,
  CreateAdminAlbumInput,
  DeleteAdminAlbumInput,
  UpdateAdminAlbumInput,
} from "./admin.validators";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const likePattern = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

// ---------- GET /api/admin/artists & GET /api/admin/genres ----------
export async function listAdminArtists(q: AdminOptionSearchQuery) {
  const where = q.q ? sql`${artists.name} ilike ${likePattern(q.q)}` : undefined;
  return db
    .select({ id: artists.id, mbid: artists.mbid, name: artists.name })
    .from(artists)
    .where(where)
    .orderBy(asc(artists.name))
    .limit(q.limit);
}

export async function listAdminGenres(q: AdminOptionSearchQuery) {
  const where = q.q ? sql`${genres.name} ilike ${likePattern(q.q)}` : undefined;
  return db
    .select({ id: genres.id, name: genres.name })
    .from(genres)
    .where(where)
    .orderBy(asc(genres.name))
    .limit(q.limit);
}

async function attachAdminAlbumMeta<T extends { id: string }>(rows: T[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [artistRows, genreRows, ratingRows, collectionRows] = await Promise.all([
    db
      .select({
        albumId: albumArtists.albumId,
        id: artists.id,
        mbid: artists.mbid,
        name: artists.name,
      })
      .from(albumArtists)
      .innerJoin(artists, eq(artists.id, albumArtists.artistId))
      .where(inArray(albumArtists.albumId, ids))
      .orderBy(asc(albumArtists.position)),
    db
      .select({
        albumId: albumGenres.albumId,
        id: genres.id,
        name: genres.name,
      })
      .from(albumGenres)
      .innerJoin(genres, eq(genres.id, albumGenres.genreId))
      .where(inArray(albumGenres.albumId, ids))
      .orderBy(asc(genres.name)),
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
    db
      .select({
        albumId: collections.albumId,
        count: sql<number>`count(*)::int`,
      })
      .from(collections)
      .where(inArray(collections.albumId, ids))
      .groupBy(collections.albumId),
  ]);

  const artistMap = new Map<string, { id: string; mbid: string | null; name: string }[]>();
  for (const a of artistRows) {
    const list = artistMap.get(a.albumId) ?? [];
    list.push({ id: a.id, mbid: a.mbid, name: a.name });
    artistMap.set(a.albumId, list);
  }

  const genreMap = new Map<string, { id: string; name: string }[]>();
  for (const g of genreRows) {
    const list = genreMap.get(g.albumId) ?? [];
    list.push({ id: g.id, name: g.name });
    genreMap.set(g.albumId, list);
  }

  const ratingMap = new Map(ratingRows.map((r) => [r.albumId, r]));
  const colMap = new Map(collectionRows.map((c) => [c.albumId, c.count]));

  return rows.map((row) => {
    const rating = ratingMap.get(row.id);
    return {
      ...row,
      artists: artistMap.get(row.id) ?? [],
      genres: genreMap.get(row.id) ?? [],
      averageRating: rating?.avg != null ? Number(rating.avg) : null,
      reviewCount: rating?.count ?? 0,
      collectionCount: colMap.get(row.id) ?? 0,
    };
  });
}

// ---------- GET /api/admin/albums ----------
export async function listAdminAlbums(q: AdminAlbumsQuery) {
  const conditions: SQL[] = [];

  if (q.q) {
    const p = likePattern(q.q);
    conditions.push(sql`(
      ${albums.title} ilike ${p}
      or exists (
        select 1 from ${albumArtists} aa
        join ${artists} a on a.id = aa.artist_id
        where aa.album_id = ${albums.id} and a.name ilike ${p}
      )
    )`);
  }
  if (q.genre) {
    conditions.push(sql`exists (
      select 1 from ${albumGenres} ag
      join ${genres} g on g.id = ag.genre_id
      where ag.album_id = ${albums.id} and lower(g.name) = ${q.genre}
    )`);
  }
  if (q.year) conditions.push(eq(albums.releaseYear, q.year));
  if (q.primaryType) conditions.push(eq(albums.primaryType, q.primaryType));

  const where = conditions.length ? and(...conditions) : undefined;

  const order =
    q.sort === "title"
      ? [asc(albums.title), asc(albums.id)]
      : q.sort === "oldest"
        ? [sql`${albums.releaseYear} asc nulls last`, asc(albums.title), asc(albums.id)]
        : q.sort === "newest"
          ? [sql`${albums.releaseYear} desc nulls last`, asc(albums.title), asc(albums.id)]
          : [desc(albums.createdAt), asc(albums.id)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: albums.id,
        mbid: albums.mbid,
        title: albums.title,
        primaryType: albums.primaryType,
        secondaryTypes: albums.secondaryTypes,
        firstReleaseDate: albums.firstReleaseDate,
        releaseYear: albums.releaseYear,
        coverUrl: albums.coverUrl,
        metadataSource: albums.metadataSource,
        createdAt: albums.createdAt,
        updatedAt: albums.updatedAt,
      })
      .from(albums)
      .where(where)
      .orderBy(...order)
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(albums).where(where),
  ]);

  return {
    items: await attachAdminAlbumMeta(rows),
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  };
}

// ---------- GET /api/admin/albums/:id ----------
export async function getAdminAlbumDetail(albumId: string) {
  const [base] = await db
    .select({
      id: albums.id,
      mbid: albums.mbid,
      title: albums.title,
      primaryType: albums.primaryType,
      secondaryTypes: albums.secondaryTypes,
      firstReleaseDate: albums.firstReleaseDate,
      releaseYear: albums.releaseYear,
      coverUrl: albums.coverUrl,
      description: albums.description,
      metadataSource: albums.metadataSource,
      formats: albums.formatFamilies,
      createdAt: albums.createdAt,
      updatedAt: albums.updatedAt,
    })
    .from(albums)
    .where(eq(albums.id, albumId))
    .limit(1);

  if (!base) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");

  const [[hydrated], releaseRows, recentLogs] = await Promise.all([
    attachAdminAlbumMeta([base]),
    db
      .select({
        id: releases.id,
        mbid: releases.mbid,
        title: releases.title,
        releaseDate: releases.releaseDate,
        country: releases.country,
        barcode: releases.barcode,
        format: releases.format,
        status: releases.status,
      })
      .from(releases)
      .where(eq(releases.albumId, albumId))
      .orderBy(sql`${releases.releaseDate} asc nulls last`, asc(releases.title)),
    db
      .select({
        id: moderationLogs.id,
        action: moderationLogs.action,
        reason: moderationLogs.reason,
        metadata: moderationLogs.metadata,
        createdAt: moderationLogs.createdAt,
        actor: {
          id: users.id,
          username: users.username,
          role: users.role,
        },
      })
      .from(moderationLogs)
      .innerJoin(users, eq(users.id, moderationLogs.adminId))
      .where(
        and(eq(moderationLogs.targetType, "album"), eq(moderationLogs.targetId, albumId))
      )
      .orderBy(desc(moderationLogs.createdAt))
      .limit(10),
  ]);

  return {
    ...hydrated,
    releases: releaseRows,
    recentModerationLogs: recentLogs,
  };
}

// ---------- Helper validasi & resolusi relasi artist / genre ----------
async function resolveArtistIds(
  tx: Tx,
  artistIds: string[],
  newArtists: string[]
): Promise<string[]> {
  if (artistIds.length > 0) {
    const found = await tx
      .select({ id: artists.id })
      .from(artists)
      .where(inArray(artists.id, artistIds));
    if (found.length !== artistIds.length) {
      throw new AppError(
        422,
        "Salah satu artistId tidak ditemukan di database",
        "INVALID_REFERENCE"
      );
    }
  }

  const finalIds = [...artistIds];
  for (const name of newArtists) {
    const [existing] = await tx
      .select({ id: artists.id })
      .from(artists)
      .where(sql`lower(${artists.name}) = lower(${name})`)
      .limit(1);

    if (existing) {
      if (!finalIds.includes(existing.id)) finalIds.push(existing.id);
    } else {
      const [created] = await tx
        .insert(artists)
        .values({ mbid: null, name, sortName: name })
        .returning({ id: artists.id });
      finalIds.push(created.id);
    }
  }
  return finalIds;
}

async function resolveGenreIds(
  tx: Tx,
  genreIds: string[],
  newGenres: string[]
): Promise<string[]> {
  if (genreIds.length > 0) {
    const found = await tx
      .select({ id: genres.id })
      .from(genres)
      .where(inArray(genres.id, genreIds));
    if (found.length !== genreIds.length) {
      throw new AppError(
        422,
        "Salah satu genreId tidak ditemukan di database",
        "INVALID_REFERENCE"
      );
    }
  }

  const finalIds = [...genreIds];
  if (newGenres.length > 0) {
    const upserted = await tx
      .insert(genres)
      .values(newGenres.map((name) => ({ name })))
      .onConflictDoUpdate({ target: genres.name, set: { name: sql`excluded.name` } })
      .returning({ id: genres.id });

    for (const g of upserted) {
      if (!finalIds.includes(g.id)) finalIds.push(g.id);
    }
  }
  return finalIds;
}

// ---------- POST /api/admin/albums ----------
export async function createAdminAlbum(actor: AuthUser, input: CreateAdminAlbumInput) {
  const decision = canManageCatalog({ actor });
  if (!decision.ok) throw new AppError(decision.status, decision.message, decision.code);

  const createdId = await db.transaction(async (tx) => {
    const finalArtistIds = await resolveArtistIds(tx, input.artistIds, input.newArtists);
    const finalGenreIds = await resolveGenreIds(tx, input.genreIds, input.newGenres);

    const firstReleaseDate = input.firstReleaseDate ?? null;
    const releaseYear = deriveReleaseYear(firstReleaseDate, input.releaseYear);
    const coverUrl = input.coverUrl ?? null;

    let albumId: string;
    try {
      const [inserted] = await tx
        .insert(albums)
        .values({
          mbid: input.mbid ?? null,
          title: input.title,
          primaryType: input.primaryType ?? "Album",
          // Wajib [] (bukan null) agar album tampil pada kategori default 'albums_eps' di katalog publik
          secondaryTypes: [],
          firstReleaseDate,
          releaseYear,
          coverUrl,
          artworkSource: coverUrl ? "admin" : null,
          metadataSource: "admin",
          description: input.description ?? null,
        })
        .returning({ id: albums.id });
      albumId = inserted.id;
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppError(409, "MBID sudah dipakai oleh album lain", "ALBUM_MBID_TAKEN");
      }
      throw err;
    }

    await tx.insert(albumArtists).values(
      finalArtistIds.map((artistId, idx) => ({
        albumId,
        artistId,
        position: idx,
      }))
    );

    if (finalGenreIds.length > 0) {
      await tx.insert(albumGenres).values(
        finalGenreIds.map((genreId) => ({
          albumId,
          genreId,
        }))
      );
    }

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "album",
      targetId: albumId,
      action: "catalog.create",
      reason: input.reason ?? "Menambahkan album baru ke katalog",
      metadata: buildLogMetadata({
        action: "catalog.create",
        albumId,
        title: input.title,
      }),
    });

    return albumId;
  });

  return getAdminAlbumDetail(createdId);
}

// ---------- PATCH /api/admin/albums/:id ----------
export async function updateAdminAlbum(
  actor: AuthUser,
  albumId: string,
  input: UpdateAdminAlbumInput
) {
  const decision = canManageCatalog({ actor });
  if (!decision.ok) throw new AppError(decision.status, decision.message, decision.code);

  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        id: albums.id,
        mbid: albums.mbid,
        title: albums.title,
        primaryType: albums.primaryType,
        firstReleaseDate: albums.firstReleaseDate,
        releaseYear: albums.releaseYear,
        coverUrl: albums.coverUrl,
        description: albums.description,
      })
      .from(albums)
      .where(eq(albums.id, albumId))
      .for("update");

    if (!current) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");

    const [curArtists, curGenres] = await Promise.all([
      tx
        .select({ artistId: albumArtists.artistId })
        .from(albumArtists)
        .where(eq(albumArtists.albumId, albumId))
        .orderBy(asc(albumArtists.position)),
      tx
        .select({ genreId: albumGenres.genreId })
        .from(albumGenres)
        .where(eq(albumGenres.albumId, albumId)),
    ]);

    const beforeArtistIds = curArtists.map((a) => a.artistId);
    const beforeGenreIds = curGenres.map((g) => g.genreId);

    const nextFirstReleaseDate =
      input.firstReleaseDate !== undefined ? input.firstReleaseDate : current.firstReleaseDate;

    const nextReleaseYear =
      input.releaseYear !== undefined
        ? input.releaseYear
        : input.firstReleaseDate !== undefined
          ? deriveReleaseYear(nextFirstReleaseDate, undefined)
          : current.releaseYear;

    const nextArtistIds =
      input.artistIds !== undefined || input.newArtists !== undefined
        ? await resolveArtistIds(
            tx,
            input.artistIds ?? beforeArtistIds,
            input.newArtists ?? []
          )
        : beforeArtistIds;

    if (nextArtistIds.length === 0) {
      throw new AppError(422, "Album wajib memiliki minimal 1 artis", "VALIDATION_ERROR");
    }

    const nextGenreIds =
      input.genreIds !== undefined || input.newGenres !== undefined
        ? await resolveGenreIds(
            tx,
            input.genreIds ?? beforeGenreIds,
            input.newGenres ?? []
          )
        : beforeGenreIds;

    const beforeSnap: AlbumComparableSnapshot = {
      mbid: current.mbid,
      title: current.title,
      primaryType: current.primaryType,
      firstReleaseDate: current.firstReleaseDate,
      releaseYear: current.releaseYear,
      coverUrl: current.coverUrl,
      description: current.description,
      artistIds: beforeArtistIds,
      genreIds: beforeGenreIds,
    };

    const afterSnap: AlbumComparableSnapshot = {
      mbid: input.mbid !== undefined ? input.mbid : current.mbid,
      title: input.title !== undefined ? input.title : current.title,
      primaryType: input.primaryType !== undefined ? input.primaryType : current.primaryType,
      firstReleaseDate: nextFirstReleaseDate,
      releaseYear: nextReleaseYear,
      coverUrl: input.coverUrl !== undefined ? input.coverUrl : current.coverUrl,
      description: input.description !== undefined ? input.description : current.description,
      artistIds: nextArtistIds,
      genreIds: nextGenreIds,
    };

    const changedFields = computeChangedFields(beforeSnap, afterSnap);
    if (changedFields.length === 0) {
      throw new AppError(409, "Tidak ada perubahan pada data album", "NO_CHANGES");
    }

    try {
      await tx
        .update(albums)
        .set({
          mbid: afterSnap.mbid,
          title: afterSnap.title,
          primaryType: afterSnap.primaryType,
          firstReleaseDate: afterSnap.firstReleaseDate,
          releaseYear: afterSnap.releaseYear,
          coverUrl: afterSnap.coverUrl,
          ...(input.coverUrl !== undefined
            ? { artworkSource: afterSnap.coverUrl ? "admin" : null }
            : {}),
          description: afterSnap.description,
          updatedAt: new Date(),
        })
        .where(eq(albums.id, albumId));
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppError(409, "MBID sudah dipakai oleh album lain", "ALBUM_MBID_TAKEN");
      }
      throw err;
    }

    if (changedFields.includes("artistIds")) {
      await tx.delete(albumArtists).where(eq(albumArtists.albumId, albumId));
      await tx.insert(albumArtists).values(
        nextArtistIds.map((artistId, idx) => ({
          albumId,
          artistId,
          position: idx,
        }))
      );
    }

    if (changedFields.includes("genreIds")) {
      await tx.delete(albumGenres).where(eq(albumGenres.albumId, albumId));
      if (nextGenreIds.length > 0) {
        await tx.insert(albumGenres).values(
          nextGenreIds.map((genreId) => ({
            albumId,
            genreId,
          }))
        );
      }
    }

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "album",
      targetId: albumId,
      action: "catalog.update",
      reason: input.reason,
      metadata: buildLogMetadata({
        action: "catalog.update",
        albumId,
        title: afterSnap.title,
        changedFields,
      }),
    });
  });

  return getAdminAlbumDetail(albumId);
}

// ---------- DELETE /api/admin/albums/:id ----------
export async function deleteAdminAlbum(
  actor: AuthUser,
  albumId: string,
  input: DeleteAdminAlbumInput
) {
  const decision = canManageCatalog({ actor });
  if (!decision.ok) throw new AppError(decision.status, decision.message, decision.code);

  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        id: albums.id,
        title: albums.title,
      })
      .from(albums)
      .where(eq(albums.id, albumId))
      .for("update");

    if (!current) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");

    await tx.delete(albums).where(eq(albums.id, albumId));

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "album",
      targetId: albumId,
      action: "catalog.delete",
      reason: input.reason,
      metadata: buildLogMetadata({
        action: "catalog.delete",
        albumId,
        title: current.title,
      }),
    });

    return { id: current.id, title: current.title };
  });
}