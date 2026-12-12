import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { albums, reviews, users } from "../../db/schema";
import { isUniqueViolation } from "../../lib/db-errors";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { getAlbumSummaries } from "../albums/albums.service";
import { getReviewEngagementMap } from "../community/likes.service";
import type {
  CreateReviewInput, PageQuery, ReviewListQuery, UpdateReviewInput,
} from "./reviews.validators";

// Kolom lengkap, untuk pemilik review
const ownColumns = {
  id: reviews.id,
  albumId: reviews.albumId,
  rating: reviews.rating,
  body: reviews.body,
  visibility: reviews.visibility,
  moderationStatus: reviews.moderationStatus,
  createdAt: reviews.createdAt,
  updatedAt: reviews.updatedAt,
};

// numeric dari Drizzle berupa string ("4.5"). Ubah ke number.
const withNumberRating = <T extends { rating: string }>(r: T) => ({ ...r, rating: Number(r.rating) });

const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

function orderFor(sort: ReviewListQuery["sort"]): SQL[] {
  if (sort === "highest") return [desc(reviews.rating), desc(reviews.createdAt), asc(reviews.id)];
  if (sort === "lowest") return [asc(reviews.rating), desc(reviews.createdAt), asc(reviews.id)];
  return [desc(reviews.createdAt), asc(reviews.id)];
}

const isPublic = and(eq(reviews.moderationStatus, "published"), eq(reviews.visibility, "public"));

async function assertAlbumExists(albumId: string) {
  const [row] = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, albumId)).limit(1);
  if (!row) throw new AppError(404, "Album tidak ditemukan", "ALBUM_NOT_FOUND");
}

async function findOwned(userId: string, id: string) {
  const [row] = await db
    .select({ id: reviews.id, userId: reviews.userId, moderationStatus: reviews.moderationStatus })
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  if (!row) throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
  if (row.userId !== userId) throw new AppError(403, "Ini bukan review milikmu", "FORBIDDEN");
  return row;
}

// ---------- publik: review sebuah album ----------
export async function listAlbumReviews(
  albumId: string,
  q: ReviewListQuery,
  viewerId?: string
) {
  await assertAlbumExists(albumId);
  const conditions: SQL[] = [eq(reviews.albumId, albumId), isPublic!];
  if (q.rating !== undefined) {
    conditions.push(sql`ceil(${reviews.rating}::numeric)::int = ${q.rating}`);
  }
  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        body: reviews.body,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
        author: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(where)
      .orderBy(...orderFor(q.sort))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(reviews).where(where),
  ]);

  const engagementMap = await getReviewEngagementMap(
    rows.map((r) => r.id),
    viewerId
  );

  const items = rows.map((r) => {
    const eng = engagementMap.get(r.id) ?? {
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
    };
    return {
      ...withNumberRating(r),
      likeCount: eng.likeCount,
      commentCount: eng.commentCount,
      likedByMe: eng.likedByMe,
    };
  });

  return { items, meta: pageMeta(q.page, q.limit, total) };
}

// ---------- review milikku untuk satu album ----------
export async function getMyReviewForAlbum(userId: string, albumId: string) {
  const [row] = await db
    .select(ownColumns)
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.albumId, albumId)))
    .limit(1);
  return row ? withNumberRating(row) : null;
}

// ---------- buat ----------
export async function createReview(userId: string, albumId: string, input: CreateReviewInput) {
  await assertAlbumExists(albumId);
  try {
    const [created] = await db
      .insert(reviews)
      .values({
        userId,
        albumId,
        rating: input.rating.toFixed(1),
        body: input.body ?? null,
        visibility: input.visibility,
      })
      .returning(ownColumns);
    return withNumberRating(created);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, "Kamu sudah mereview album ini. Edit review yang ada.", "REVIEW_EXISTS");
    }
    throw err;
  }
}

// ---------- ubah ----------
export async function updateReview(userId: string, id: string, input: UpdateReviewInput) {
  const existing = await findOwned(userId, id);
  if (existing.moderationStatus === "hidden") {
    throw new AppError(403, "Review disembunyikan admin dan tidak bisa diubah", "REVIEW_HIDDEN");
  }

  const patch: Partial<typeof reviews.$inferInsert> = { updatedAt: new Date() };
  if (input.rating !== undefined) patch.rating = input.rating.toFixed(1);
  if (input.body !== undefined) patch.body = input.body;
  if (input.visibility !== undefined) patch.visibility = input.visibility;

  const [updated] = await db
    .update(reviews)
    .set(patch)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .returning(ownColumns);
  if (!updated) throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
  return withNumberRating(updated);
}

// ---------- hapus ----------
export async function deleteReview(userId: string, id: string) {
  await findOwned(userId, id);
  await db.delete(reviews).where(and(eq(reviews.id, id), eq(reviews.userId, userId)));
  return { deleted: true };
}

// ---------- semua review milikku ----------
export async function listMyReviews(userId: string, q: PageQuery) {
  const where = eq(reviews.userId, userId);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(ownColumns)
      .from(reviews)
      .where(where)
      .orderBy(...orderFor("newest"))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(reviews).where(where),
  ]);

  const summaries = await getAlbumSummaries([...new Set(rows.map((r) => r.albumId))]);
  const items = rows.map((r) => ({ ...withNumberRating(r), album: summaries.get(r.albumId) ?? null }));
  return { items, meta: pageMeta(q.page, q.limit, total) };
}

// ---------- review publik milik satu user ----------
export async function listUserReviews(
  username: string,
  viewer: AuthUser | undefined,
  q: ReviewListQuery
) {
  const [owner] = await db
    .select({ id: users.id, profileVisibility: users.profileVisibility, status: users.status })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  const isStaff = Boolean(viewer && viewer.role === "admin");
  if (!owner || (owner.status !== "active" && !isStaff)) {
    throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");
  }

  const canSeePrivateProfile = Boolean(viewer && (viewer.id === owner.id || isStaff));
  if (owner.profileVisibility === "private" && !canSeePrivateProfile) {
    throw new AppError(403, "Profil ini bersifat privat", "PROFILE_PRIVATE");
  }

  const where = and(eq(reviews.userId, owner.id), isPublic);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: reviews.id,
        albumId: reviews.albumId,
        rating: reviews.rating,
        body: reviews.body,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
      })
      .from(reviews)
      .where(where)
      .orderBy(...orderFor(q.sort))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(reviews).where(where),
  ]);

  const [summaries, engagementMap] = await Promise.all([
    getAlbumSummaries([...new Set(rows.map((r) => r.albumId))]),
    getReviewEngagementMap(
      rows.map((r) => r.id),
      viewer?.id
    ),
  ]);

  const items = rows.map((r) => {
    const eng = engagementMap.get(r.id) ?? {
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
    };
    return {
      ...withNumberRating(r),
      likeCount: eng.likeCount,
      commentCount: eng.commentCount,
      likedByMe: eng.likedByMe,
      album: summaries.get(r.albumId) ?? null,
    };
  });

  return { items, meta: pageMeta(q.page, q.limit, total) };
}