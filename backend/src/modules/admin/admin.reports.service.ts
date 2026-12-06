import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { albums, moderationLogs, reviewReports, reviews, users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { buildLogMetadata } from "./admin.policy";
import type { AdminReportsQuery, ResolveAdminReportInput } from "./admin.validators";

type ReportBaseRow = {
  id: string;
  reviewId: string;
  reporterId: string | null;
  reasonCategory: (typeof reviewReports.$inferSelect)["reasonCategory"];
  details: string | null;
  status: (typeof reviewReports.$inferSelect)["status"];
  resolvedById: string | null;
  resolvedAt: Date | null;
  resolutionNote: string | null;
  createdAt: Date;
};

async function hydrateReports(rows: ReportBaseRow[]) {
  if (rows.length === 0) return [];

  const reviewIds = [...new Set(rows.map((r) => r.reviewId))];
  const userIds = [
    ...new Set(
      rows.flatMap((r) => [
        ...(r.reporterId ? [r.reporterId] : []),
        ...(r.resolvedById ? [r.resolvedById] : []),
      ])
    ),
  ];

  const [userRows, openCountRows, reviewRows] = await Promise.all([
    userIds.length
      ? db
          .select({
            id: users.id,
            username: users.username,
            displayName: users.displayName,
            role: users.role,
          })
          .from(users)
          .where(inArray(users.id, userIds))
      : [],
    db
      .select({
        reviewId: reviewReports.reviewId,
        openCount: sql<number>`count(*)::int`,
      })
      .from(reviewReports)
      .where(
        and(inArray(reviewReports.reviewId, reviewIds), eq(reviewReports.status, "open"))
      )
      .groupBy(reviewReports.reviewId),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        body: reviews.body,
        moderationStatus: reviews.moderationStatus,
        author: {
          id: users.id,
          username: users.username,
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
      .where(inArray(reviews.id, reviewIds)),
  ]);

  const userMap = new Map(userRows.map((u) => [u.id, u]));
  const openCountMap = new Map(openCountRows.map((c) => [c.reviewId, c.openCount]));
  const reviewMap = new Map(
    reviewRows.map((rev) => [rev.id, { ...rev, rating: Number(rev.rating) }])
  );

  return rows.map((row) => {
    const rep = row.reporterId ? userMap.get(row.reporterId) : undefined;
    const resBy = row.resolvedById ? userMap.get(row.resolvedById) : undefined;

    return {
      id: row.id,
      status: row.status,
      reasonCategory: row.reasonCategory,
      details: row.details,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
      resolutionNote: row.resolutionNote,
      reporter: rep
        ? { id: rep.id, username: rep.username, displayName: rep.displayName }
        : null,
      resolvedBy: resBy
        ? { id: resBy.id, username: resBy.username, role: resBy.role }
        : null,
      openReportCountForReview: openCountMap.get(row.reviewId) ?? 0,
      review: reviewMap.get(row.reviewId) ?? null,
    };
  });
}

// ---------- GET /api/admin/reports ----------
export async function listAdminReports(q: AdminReportsQuery) {
  const conditions: SQL[] = [];

  if (q.status !== "all") {
    conditions.push(eq(reviewReports.status, q.status));
  }
  if (q.reasonCategory) {
    conditions.push(eq(reviewReports.reasonCategory, q.reasonCategory));
  }
  if (q.reviewId) {
    conditions.push(eq(reviewReports.reviewId, q.reviewId));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: reviewReports.id,
        reviewId: reviewReports.reviewId,
        reporterId: reviewReports.reporterId,
        reasonCategory: reviewReports.reasonCategory,
        details: reviewReports.details,
        status: reviewReports.status,
        resolvedById: reviewReports.resolvedBy,
        resolvedAt: reviewReports.resolvedAt,
        resolutionNote: reviewReports.resolutionNote,
        createdAt: reviewReports.createdAt,
      })
      .from(reviewReports)
      .where(where)
      .orderBy(desc(reviewReports.createdAt), asc(reviewReports.id))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(reviewReports).where(where),
  ]);

  const items = await hydrateReports(rows);

  return {
    items,
    meta: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  };
}

async function getAdminReportById(reportId: string) {
  const rows = await db
    .select({
      id: reviewReports.id,
      reviewId: reviewReports.reviewId,
      reporterId: reviewReports.reporterId,
      reasonCategory: reviewReports.reasonCategory,
      details: reviewReports.details,
      status: reviewReports.status,
      resolvedById: reviewReports.resolvedBy,
      resolvedAt: reviewReports.resolvedAt,
      resolutionNote: reviewReports.resolutionNote,
      createdAt: reviewReports.createdAt,
    })
    .from(reviewReports)
    .where(eq(reviewReports.id, reportId))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError(404, "Laporan tidak ditemukan", "REPORT_NOT_FOUND");
  }
  const [item] = await hydrateReports(rows);
  return item;
}

// ---------- PATCH /api/admin/reports/:id/resolve ----------
export async function resolveAdminReport(
  actor: AuthUser,
  reportId: string,
  input: ResolveAdminReportInput
) {
  await db.transaction(async (tx) => {
    // Kunci baris laporan agar tidak terjadi double-resolve bersamaan
    const [lockedReport] = await tx
      .select({
        id: reviewReports.id,
        reviewId: reviewReports.reviewId,
        status: reviewReports.status,
      })
      .from(reviewReports)
      .where(eq(reviewReports.id, reportId))
      .for("update");

    if (!lockedReport) {
      throw new AppError(404, "Laporan tidak ditemukan", "REPORT_NOT_FOUND");
    }
    if (lockedReport.status !== "open") {
      throw new AppError(
        409,
        `Laporan ini sudah diproses sebelumnya (status: ${lockedReport.status})`,
        "REPORT_ALREADY_PROCESSED"
      );
    }

    const now = new Date();

    if (input.action === "hide_review") {
      // 1. Sembunyikan review bila saat ini masih 'published'.
      //    Jika sudah 'hidden' sebelumnya, jangan gagalkan transaksi — tetap tutup seluruh laporan open!
      const [hiddenReview] = await tx
        .update(reviews)
        .set({ moderationStatus: "hidden", updatedAt: now })
        .where(
          and(
            eq(reviews.id, lockedReport.reviewId),
            eq(reviews.moderationStatus, "published")
          )
        )
        .returning({
          id: reviews.id,
          albumId: reviews.albumId,
          userId: reviews.userId,
        });

      if (hiddenReview) {
        await tx.insert(moderationLogs).values({
          adminId: actor.id,
          targetType: "review",
          targetId: hiddenReview.id,
          action: "review.hide",
          reason: input.note,
          metadata: buildLogMetadata({
            action: "review.hide",
            reviewId: hiddenReview.id,
            albumId: hiddenReview.albumId,
            authorId: hiddenReview.userId,
            reportId: lockedReport.id,
          }),
        });
      }

      // 2. Tutup SEMUA laporan berstatus 'open' untuk review_id yang sama sekaligus
      const closedReports = await tx
        .update(reviewReports)
        .set({
          status: "resolved",
          resolvedBy: actor.id,
          resolvedAt: now,
          resolutionNote: input.note,
        })
        .where(
          and(
            eq(reviewReports.reviewId, lockedReport.reviewId),
            eq(reviewReports.status, "open")
          )
        )
        .returning({ id: reviewReports.id });

      // 3. Catat log report.resolve
      await tx.insert(moderationLogs).values({
        adminId: actor.id,
        targetType: "report",
        targetId: lockedReport.id,
        action: "report.resolve",
        reason: input.note,
        metadata: buildLogMetadata({
          action: "report.resolve",
          reportId: lockedReport.id,
          reviewId: lockedReport.reviewId,
          resolvedCount: closedReports.length,
          resolutionAction: "hide_review",
        }),
      });
    } else {
      // action === "dismiss"
      const [dismissed] = await tx
        .update(reviewReports)
        .set({
          status: "dismissed",
          resolvedBy: actor.id,
          resolvedAt: now,
          resolutionNote: input.note,
        })
        .where(and(eq(reviewReports.id, lockedReport.id), eq(reviewReports.status, "open")))
        .returning({ id: reviewReports.id });

      if (!dismissed) {
        throw new AppError(409, "Laporan ini sudah diproses", "REPORT_ALREADY_PROCESSED");
      }

      await tx.insert(moderationLogs).values({
        adminId: actor.id,
        targetType: "report",
        targetId: lockedReport.id,
        action: "report.dismiss",
        reason: input.note,
        metadata: buildLogMetadata({
          action: "report.dismiss",
          reportId: lockedReport.id,
          reviewId: lockedReport.reviewId,
        }),
      });
    }
  });

  return getAdminReportById(reportId);
}