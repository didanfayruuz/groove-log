import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { reviewReports, reviews, users } from "../../db/schema";
import { isUniqueViolation } from "../../lib/db-errors";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { canSubmitReviewReport } from "./community.helpers";
import type { CreateReportInput } from "./community.validators";

// ---------- POST /api/reviews/:id/report ----------
export async function createReviewReport(
  actor: AuthUser,
  reviewId: string,
  input: CreateReportInput
) {
  const [targetReview] = await db
    .select({
      id: reviews.id,
      authorId: reviews.userId,
      visibility: reviews.visibility,
      moderationStatus: reviews.moderationStatus,
      authorStatus: users.status,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (!targetReview) {
    throw new AppError(404, "Review tidak ditemukan", "REVIEW_NOT_FOUND");
  }

  const decision = canSubmitReviewReport({
    actorId: actor.id,
    reviewAuthorId: targetReview.authorId,
    reviewVisibility: targetReview.visibility,
    reviewModerationStatus: targetReview.moderationStatus,
    authorStatus: targetReview.authorStatus,
  });

  if (!decision.ok) {
    throw new AppError(decision.status, decision.message, decision.code);
  }

  // Pre-check laporan 'open' dari pelapor yang sama
  const [existingOpen] = await db
    .select({ id: reviewReports.id })
    .from(reviewReports)
    .where(
      and(
        eq(reviewReports.reviewId, reviewId),
        eq(reviewReports.reporterId, actor.id),
        eq(reviewReports.status, "open")
      )
    )
    .limit(1);

  if (existingOpen) {
    throw new AppError(
      409,
      "Kamu sudah melaporkan review ini dan laporanmu masih dalam antrean peninjauan",
      "REPORT_ALREADY_EXISTS"
    );
  }

  try {
    const [created] = await db
      .insert(reviewReports)
      .values({
        reviewId,
        reporterId: actor.id,
        reasonCategory: input.reasonCategory,
        details: input.details ?? null,
        status: "open",
      })
      .returning({
        id: reviewReports.id,
        reviewId: reviewReports.reviewId,
        reasonCategory: reviewReports.reasonCategory,
        details: reviewReports.details,
        status: reviewReports.status,
        createdAt: reviewReports.createdAt,
      });

    return created;
  } catch (err) {
    // Partial unique index `review_reports_open_uq` menjaga dari race request bersamaan
    if (isUniqueViolation(err)) {
      throw new AppError(
        409,
        "Kamu sudah melaporkan review ini dan laporanmu masih dalam antrean peninjauan",
        "REPORT_ALREADY_EXISTS"
      );
    }
    throw err;
  }
}