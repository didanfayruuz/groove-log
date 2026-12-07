import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { albumArtists, albums, artists, moderationLogs, reviews, users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { buildLogMetadata } from "./admin.policy";
import type { AdminReviewsQuery } from "./admin.validators";

const likePattern = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

async function attachAlbumArtistsAndLastMod<
  T extends { id: string; album: { id: string; title: string; coverUrl: string | null } }
>(rows: T[]) {
  if (rows.length === 0) return [];
  const reviewIds = rows.map((r) => r.id);
  const albumIds = [...new Set(rows.map((r) => r.album.id))];

  const [artistRows, logRows] = await Promise.all([
    db
      .select({ albumId: albumArtists.albumId, id: artists.id, name: artists.name })
      .from(albumArtists)
      .innerJoin(artists, eq(artists.id, albumArtists.artistId))
      .where(inArray(albumArtists.albumId, albumIds))
      .orderBy(asc(albumArtists.position)),
    db
      .select({
        targetId: moderationLogs.targetId,
        action: moderationLogs.action,
        reason: moderationLogs.reason,
        createdAt: moderationLogs.createdAt,
        actor: { id: users.id, username: users.username },
      })
      .from(moderationLogs)
      .innerJoin(users, eq(users.id, moderationLogs.adminId))
      .where(
        and(
          eq(moderationLogs.targetType, "review"),
          inArray(moderationLogs.targetId, reviewIds)
        )
      )
      .orderBy(desc(moderationLogs.createdAt)),
  ]);

  const artistMap = new Map<string, { id: string; name: string }[]>();
  for (const a of artistRows) {
    const list = artistMap.get(a.albumId) ?? [];
    list.push({ id: a.id, name: a.name });
    artistMap.set(a.albumId, list);
  }

  // Karena logRows sudah terurut createdAt DESC, kemunculan pertama per targetId adalah yang terbaru
  const lastModMap = new Map<
    string,
    { action: string; reason: string; createdAt: Date; actor: { id: string; username: string } }
  >();
  for (const l of logRows) {
    if (!lastModMap.has(l.targetId)) {
      lastModMap.set(l.targetId, {
        action: l.action,
        reason: l.reason,
        createdAt: l.createdAt,
        actor: l.actor,
      });
    }
  }

  return rows.map((r) => ({
    ...r,
    album: {
      ...r.album,
      artists: artistMap.get(r.album.id) ?? [],
    },
    lastModeration: lastModMap.get(r.id) ?? null,
  }));
}

// ---------- GET /api/admin/reviews ----------
export async function listModerationReviews(q: AdminReviewsQuery) {
  // Antrean moderasi HANYA memuat review dengan visibility = 'public'
  const conditions: SQL[] = [eq(reviews.visibility, "public")];

  if (q.status) conditions.push(eq(reviews.moderationStatus, q.status));
  if (q.userId) conditions.push(eq(reviews.userId, q.userId));
  if (q.albumId) conditions.push(eq(reviews.albumId, q.albumId));
  if (q.q) {
    const p = likePattern(q.q);
    conditions.push(
      sql`(coalesce(${reviews.body}, '') ilike ${p} or ${users.username} ilike ${p} or ${albums.title} ilike ${p})`
    );
  }

  const where = and(...conditions);

  const order =
    q.sort === "highest"
      ? [desc(reviews.rating), desc(reviews.createdAt), asc(reviews.id)]
      : q.sort === "lowest"
        ? [asc(reviews.rating), desc(reviews.createdAt), asc(reviews.id)]
        : q.sort === "oldest"
          ? [asc(reviews.createdAt), asc(reviews.id)]
          : [desc(reviews.createdAt), asc(reviews.id)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        body: reviews.body,
        visibility: reviews.visibility,
        moderationStatus: reviews.moderationStatus,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
        author: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          status: users.status,
        },
        album: {
          id: albums.id,
          title: albums.title,
          coverUrl: albums.coverUrl,
        },
      })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .innerJoin(albums, eq(albums.id, reviews.albumId))
      .where(where)
      .orderBy(...order)
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .innerJoin(albums, eq(albums.id, reviews.albumId))
      .where(where),
  ]);

  const hydrated = await attachAlbumArtistsAndLastMod(
    rows.map((r) => ({ ...r, rating: Number(r.rating) }))
  );

  return {
    items: hydrated,
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  };
}

// ---------- GET /api/admin/reviews/:id ----------
export async function getModerationReviewDetail(reviewId: string) {
  const [row] = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      body: reviews.body,
      visibility: reviews.visibility,
      moderationStatus: reviews.moderationStatus,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
      author: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        status: users.status,
      },
      album: {
        id: albums.id,
        title: albums.title,
        releaseYear: albums.releaseYear,
        coverUrl: albums.coverUrl,
      },
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .innerJoin(albums, eq(albums.id, reviews.albumId))
    .where(eq(reviews.id, reviewId))
    .limit(1);

  // Jangan buka review private kecuali review tersebut pernah dimoderasi (berstatus hidden)
  if (!row || (row.visibility === "private" && row.moderationStatus !== "hidden")) {
    throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
  }

  const [artistRows, history] = await Promise.all([
    db
      .select({ id: artists.id, name: artists.name })
      .from(albumArtists)
      .innerJoin(artists, eq(artists.id, albumArtists.artistId))
      .where(eq(albumArtists.albumId, row.album.id))
      .orderBy(asc(albumArtists.position)),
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
        and(eq(moderationLogs.targetType, "review"), eq(moderationLogs.targetId, reviewId))
      )
      .orderBy(desc(moderationLogs.createdAt)),
  ]);

  return {
    ...row,
    rating: Number(row.rating),
    album: {
      ...row.album,
      artists: artistRows,
    },
    lastModeration: history[0]
      ? {
          action: history[0].action,
          reason: history[0].reason,
          createdAt: history[0].createdAt,
          actor: { id: history[0].actor.id, username: history[0].actor.username },
        }
      : null,
    moderationHistory: history,
  };
}

// ---------- PATCH /api/admin/reviews/:id/hide ----------
export async function hideReview(actor: AuthUser, reviewId: string, reason: string) {
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: reviews.id,
        visibility: reviews.visibility,
        moderationStatus: reviews.moderationStatus,
      })
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (!existing || (existing.visibility === "private" && existing.moderationStatus !== "hidden")) {
      throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
    }

    const [updated] = await tx
      .update(reviews)
      .set({ moderationStatus: "hidden", updatedAt: new Date() })
      .where(and(eq(reviews.id, reviewId), eq(reviews.moderationStatus, "published")))
      .returning({
        id: reviews.id,
        albumId: reviews.albumId,
        userId: reviews.userId,
      });

    if (!updated) {
      throw new AppError(409, "Review ini sudah disembunyikan", "REVIEW_ALREADY_HIDDEN");
    }

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "review",
      targetId: reviewId,
      action: "review.hide",
      reason,
      metadata: buildLogMetadata({
        action: "review.hide",
        reviewId: updated.id,
        albumId: updated.albumId,
        authorId: updated.userId,
      }),
    });
  });

  return getModerationReviewDetail(reviewId);
}

// ---------- PATCH /api/admin/reviews/:id/restore ----------
export async function restoreReview(actor: AuthUser, reviewId: string, reason: string) {
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: reviews.id,
        visibility: reviews.visibility,
        moderationStatus: reviews.moderationStatus,
      })
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (!existing || (existing.visibility === "private" && existing.moderationStatus !== "hidden")) {
      throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
    }

    const [updated] = await tx
      .update(reviews)
      .set({ moderationStatus: "published", updatedAt: new Date() })
      .where(and(eq(reviews.id, reviewId), eq(reviews.moderationStatus, "hidden")))
      .returning({
        id: reviews.id,
        albumId: reviews.albumId,
        userId: reviews.userId,
      });

    if (!updated) {
      throw new AppError(409, "Review ini sedang tidak disembunyikan", "REVIEW_NOT_HIDDEN");
    }

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "review",
      targetId: reviewId,
      action: "review.restore",
      reason,
      metadata: buildLogMetadata({
        action: "review.restore",
        reviewId: updated.id,
        albumId: updated.albumId,
        authorId: updated.userId,
      }),
    });
  });

  return getModerationReviewDetail(reviewId);
}