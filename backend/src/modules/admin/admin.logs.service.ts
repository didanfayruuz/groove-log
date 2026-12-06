import { and, asc, desc, eq, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  albums,
  collections,
  moderationLogs,
  reviews,
  users,
  wishlists,
} from "../../db/schema";
import { parseLogDateRange } from "./admin.policy";
import type { AdminLogsQuery } from "./admin.validators";

// ---------- GET /api/admin/logs ----------
export async function listModerationLogs(q: AdminLogsQuery) {
  const conditions: SQL[] = [];

  if (q.actorId) conditions.push(eq(moderationLogs.adminId, q.actorId));
  if (q.targetType) conditions.push(eq(moderationLogs.targetType, q.targetType));
  if (q.targetId) conditions.push(eq(moderationLogs.targetId, q.targetId));
  if (q.action) conditions.push(eq(moderationLogs.action, q.action));

  const range = parseLogDateRange(q.from, q.to);
  if (range.ok) {
    if (range.fromDate) conditions.push(gte(moderationLogs.createdAt, range.fromDate));
    if (range.toDate) conditions.push(lte(moderationLogs.createdAt, range.toDate));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: moderationLogs.id,
        action: moderationLogs.action,
        targetType: moderationLogs.targetType,
        targetId: moderationLogs.targetId,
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
      .where(where)
      .orderBy(desc(moderationLogs.createdAt), asc(moderationLogs.id))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(moderationLogs).where(where),
  ]);

  // Hidrasi ringkasan target per tipe secara batch (target terhapus -> null)
  const userTargetIds = [
    ...new Set(rows.filter((r) => r.targetType === "user").map((r) => r.targetId)),
  ];
  const reviewTargetIds = [
    ...new Set(rows.filter((r) => r.targetType === "review").map((r) => r.targetId)),
  ];
  const albumTargetIds = [
    ...new Set(rows.filter((r) => r.targetType === "album").map((r) => r.targetId)),
  ];

  const [targetUsers, targetReviews, targetAlbums] = await Promise.all([
    userTargetIds.length
      ? db
          .select({
            id: users.id,
            username: users.username,
            displayName: users.displayName,
            role: users.role,
            status: users.status,
          })
          .from(users)
          .where(inArray(users.id, userTargetIds))
      : [],
    reviewTargetIds.length
      ? db
          .select({
            id: reviews.id,
            moderationStatus: reviews.moderationStatus,
            albumTitle: albums.title,
            authorUsername: users.username,
          })
          .from(reviews)
          .innerJoin(albums, eq(albums.id, reviews.albumId))
          .innerJoin(users, eq(users.id, reviews.userId))
          .where(inArray(reviews.id, reviewTargetIds))
      : [],
    albumTargetIds.length
      ? db
          .select({
            id: albums.id,
            title: albums.title,
            coverUrl: albums.coverUrl,
          })
          .from(albums)
          .where(inArray(albums.id, albumTargetIds))
      : [],
  ]);

  const userMap = new Map(targetUsers.map((u) => [u.id, u]));
  const reviewMap = new Map(targetReviews.map((r) => [r.id, r]));
  const albumMap = new Map(targetAlbums.map((a) => [a.id, a]));

  const items = rows.map((row) => {
    let target: Record<string, unknown> | null = null;
    if (row.targetType === "user") target = userMap.get(row.targetId) ?? null;
    else if (row.targetType === "review") target = reviewMap.get(row.targetId) ?? null;
    else if (row.targetType === "album") target = albumMap.get(row.targetId) ?? null;

    return { ...row, target };
  });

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

// ---------- GET /api/admin/stats ----------
export async function getAdminStats() {
  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [[userAgg], [reviewAgg], [albumAgg], [colAgg], [wishAgg], [modAgg]] =
    await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          active: sql<number>`count(*) filter (where ${users.status} = 'active')::int`,
          suspended: sql<number>`count(*) filter (where ${users.status} = 'suspended')::int`,
          banned: sql<number>`count(*) filter (where ${users.status} = 'banned')::int`,
          newLast7Days: sql<number>`count(*) filter (where ${users.createdAt} >= ${sevenDaysAgo})::int`,
          newLast30Days: sql<number>`count(*) filter (where ${users.createdAt} >= ${thirtyDaysAgo})::int`,
        })
        .from(users),
      db
        .select({
          total: sql<number>`count(*)::int`,
          published: sql<number>`count(*) filter (where ${reviews.moderationStatus} = 'published')::int`,
          hidden: sql<number>`count(*) filter (where ${reviews.moderationStatus} = 'hidden')::int`,
        })
        .from(reviews),
      db.select({ total: sql<number>`count(*)::int` }).from(albums),
      db.select({ total: sql<number>`count(*)::int` }).from(collections),
      db.select({ total: sql<number>`count(*)::int` }).from(wishlists),
      db
        .select({
          actionsLast7Days: sql<number>`count(*)::int`,
        })
        .from(moderationLogs)
        .where(gte(moderationLogs.createdAt, sevenDaysAgo)),
    ]);

  return {
    users: {
      total: userAgg.total,
      active: userAgg.active,
      suspended: userAgg.suspended,
      banned: userAgg.banned,
      newLast7Days: userAgg.newLast7Days,
      newLast30Days: userAgg.newLast30Days,
    },
    reviews: {
      total: reviewAgg.total,
      published: reviewAgg.published,
      hidden: reviewAgg.hidden,
    },
    catalog: {
      albums: albumAgg.total,
      collections: colAgg.total,
      wishlists: wishAgg.total,
    },
    moderation: {
      actionsLast7Days: modAgg.actionsLast7Days,
    },
  };
}