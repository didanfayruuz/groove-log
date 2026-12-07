import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { comments, moderationLogs, users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import type { CreateCommentInput, OffsetPageQuery } from "./community.validators";
import { assertPublicActiveReview } from "./likes.service";

const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

// ---------- GET /api/reviews/:id/comments ----------
export async function listReviewComments(reviewId: string, q: OffsetPageQuery) {
  await assertPublicActiveReview(reviewId);

  const where = and(
    eq(comments.reviewId, reviewId),
    eq(comments.moderationStatus, "published"),
    eq(users.status, "active")
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: comments.id,
        reviewId: comments.reviewId,
        body: comments.body,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
        author: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .where(where)
      .orderBy(asc(comments.createdAt), asc(comments.id))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .where(where),
  ]);

  return { items: rows, meta: pageMeta(q.page, q.limit, total) };
}

// ---------- POST /api/reviews/:id/comments ----------
export async function createReviewComment(
  actor: AuthUser,
  reviewId: string,
  input: CreateCommentInput
) {
  await assertPublicActiveReview(reviewId);

  const [created] = await db
    .insert(comments)
    .values({
      reviewId,
      userId: actor.id,
      body: input.body,
    })
    .returning({
      id: comments.id,
      reviewId: comments.reviewId,
      body: comments.body,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
    });

  const [author] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
    })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1);

  return {
    ...created,
    author,
  };
}

// ---------- DELETE /api/comments/:id ----------
export async function deleteReviewComment(actor: AuthUser, commentId: string) {
  const [existing] = await db
    .select({
      id: comments.id,
      reviewId: comments.reviewId,
      userId: comments.userId,
      moderationStatus: comments.moderationStatus,
    })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);

  if (!existing || existing.moderationStatus === "hidden") {
    throw new AppError(404, "Komentar tidak ditemukan", "COMMENT_NOT_FOUND");
  }

  // Pemilik komentar menghapus komentarnya sendiri secara permanen
  if (existing.userId === actor.id) {
    await db
      .delete(comments)
      .where(and(eq(comments.id, commentId), eq(comments.userId, actor.id)));
    return { deleted: true };
  }

  // Staf (admin / moderator) dapat menyembunyikan komentar bermasalah dengan jejak audit
  if (actor.role === "admin" || actor.role === "moderator") {
    await db.transaction(async (tx) => {
      await tx
        .update(comments)
        .set({ moderationStatus: "hidden", updatedAt: new Date() })
        .where(eq(comments.id, commentId));

      await tx.insert(moderationLogs).values({
        adminId: actor.id,
        targetType: "comment",
        targetId: existing.id,
        action: "comment.hide",
        reason: "Moderasi komentar komunitas",
        metadata: {
          commentId: existing.id,
          reviewId: existing.reviewId,
          authorId: existing.userId,
        },
      });
    });

    return { deleted: true };
  }

  throw new AppError(403, "Ini bukan komentar milikmu", "FORBIDDEN");
}