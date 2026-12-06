import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import { comments, reviewLikes, reviews, users } from "../../db/schema";
import { AppError } from "../../middleware/error";

// Pastikan review ada, berstatus public + published, dan penulisnya active.
// Dipakai bersama oleh likes.service.ts dan comments.service.ts.
export async function assertPublicActiveReview(reviewId: string) {
  const [row] = await db
    .select({
      id: reviews.id,
      albumId: reviews.albumId,
      authorId: reviews.userId,
      visibility: reviews.visibility,
      moderationStatus: reviews.moderationStatus,
      authorStatus: users.status,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (
    !row ||
    row.visibility !== "public" ||
    row.moderationStatus !== "published" ||
    row.authorStatus !== "active"
  ) {
    throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
  }

  return row;
}

export async function countActiveReviewLikes(reviewId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(reviewLikes)
    .innerJoin(users, eq(users.id, reviewLikes.userId))
    .where(and(eq(reviewLikes.reviewId, reviewId), eq(users.status, "active")));
  return row.n;
}

// ---------- POST /api/reviews/:id/like ----------
export async function likeReview(userId: string, reviewId: string) {
  await assertPublicActiveReview(reviewId);

  const [inserted] = await db
    .insert(reviewLikes)
    .values({ userId, reviewId })
    .onConflictDoNothing({ target: [reviewLikes.userId, reviewLikes.reviewId] })
    .returning({ reviewId: reviewLikes.reviewId });

  const likeCount = await countActiveReviewLikes(reviewId);

  return {
    created: Boolean(inserted),
    data: {
      reviewId,
      liked: true,
      likeCount,
    },
  };
}

// ---------- DELETE /api/reviews/:id/like ----------
export async function unlikeReview(userId: string, reviewId: string) {
  await assertPublicActiveReview(reviewId);

  await db
    .delete(reviewLikes)
    .where(and(eq(reviewLikes.userId, userId), eq(reviewLikes.reviewId, reviewId)));

  const likeCount = await countActiveReviewLikes(reviewId);

  return {
    reviewId,
    liked: false,
    likeCount,
  };
}

export interface ReviewEngagement {
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}

// Batch hydrator anti-N+1 & anti-Cartesian: dipakai oleh reviews.service.ts dan feed.service.ts
export async function getReviewEngagementMap(
  reviewIds: string[],
  viewerId?: string
): Promise<Map<string, ReviewEngagement>> {
  const result = new Map<string, ReviewEngagement>();
  if (reviewIds.length === 0) return result;

  const uniqueIds = [...new Set(reviewIds)];

  const [likeRows, commentRows, myLikeRows] = await Promise.all([
    db
      .select({
        reviewId: reviewLikes.reviewId,
        count: sql<number>`count(*)::int`,
      })
      .from(reviewLikes)
      .innerJoin(users, eq(users.id, reviewLikes.userId))
      .where(and(inArray(reviewLikes.reviewId, uniqueIds), eq(users.status, "active")))
      .groupBy(reviewLikes.reviewId),
    db
      .select({
        reviewId: comments.reviewId,
        count: sql<number>`count(*)::int`,
      })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .where(
        and(
          inArray(comments.reviewId, uniqueIds),
          eq(comments.moderationStatus, "published"),
          eq(users.status, "active")
        )
      )
      .groupBy(comments.reviewId),
    viewerId
      ? db
          .select({ reviewId: reviewLikes.reviewId })
          .from(reviewLikes)
          .where(
            and(eq(reviewLikes.userId, viewerId), inArray(reviewLikes.reviewId, uniqueIds))
          )
      : Promise.resolve([]),
  ]);

  const likeMap = new Map(likeRows.map((r) => [r.reviewId, r.count]));
  const commentMap = new Map(commentRows.map((r) => [r.reviewId, r.count]));
  const likedSet = new Set(myLikeRows.map((r) => r.reviewId));

  for (const id of uniqueIds) {
    result.set(id, {
      likeCount: likeMap.get(id) ?? 0,
      commentCount: commentMap.get(id) ?? 0,
      likedByMe: likedSet.has(id),
    });
  }

  return result;
}