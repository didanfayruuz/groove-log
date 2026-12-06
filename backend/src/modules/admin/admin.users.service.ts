import { and, asc, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { collections, moderationLogs, reviews, users, wishlists } from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import {
  buildLogMetadata,
  canChangeUserRole,
  canChangeUserStatus,
  shapeUserForActor,
  wouldRemoveLastActiveAdmin,
} from "./admin.policy";
import type {
  AdminUsersQuery,
  ChangeUserRoleInput,
  ChangeUserStatusInput,
} from "./admin.validators";

const likePattern = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

const userBaseColumns = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
  email: users.email,
  avatarUrl: users.avatarUrl,
  bio: users.bio,
  location: users.location,
  role: users.role,
  status: users.status,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

async function attachReviewCounts<T extends { id: string }>(rows: T[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const counts = await db
    .select({
      userId: reviews.userId,
      reviewCount: sql<number>`count(*)::int`,
      hiddenReviewCount: sql<number>`count(*) filter (where ${reviews.moderationStatus} = 'hidden')::int`,
    })
    .from(reviews)
    .where(inArray(reviews.userId, ids))
    .groupBy(reviews.userId);

  const countMap = new Map(counts.map((c) => [c.userId, c]));
  return rows.map((r) => {
    const c = countMap.get(r.id);
    return {
      ...r,
      reviewCount: c?.reviewCount ?? 0,
      hiddenReviewCount: c?.hiddenReviewCount ?? 0,
    };
  });
}

// ---------- GET /api/admin/users ----------
export async function listAdminUsers(actor: AuthUser, q: AdminUsersQuery) {
  const conditions: SQL[] = [];

  if (q.status) conditions.push(eq(users.status, q.status));
  if (q.role) conditions.push(eq(users.role, q.role));
  if (q.q) {
    const p = likePattern(q.q);
    // Moderator TIDAK boleh mencari user berdasarkan alamat email
    if (actor.role === "admin") {
      conditions.push(
        sql`(${users.username} ilike ${p} or coalesce(${users.displayName}, '') ilike ${p} or ${users.email} ilike ${p})`
      );
    } else {
      conditions.push(
        sql`(${users.username} ilike ${p} or coalesce(${users.displayName}, '') ilike ${p})`
      );
    }
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const order =
    q.sort === "username"
      ? [asc(users.username), asc(users.id)]
      : q.sort === "oldest"
        ? [asc(users.createdAt), asc(users.id)]
        : [desc(users.createdAt), asc(users.id)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        email: users.email,
        avatarUrl: users.avatarUrl,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(where)
      .orderBy(...order)
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(where),
  ]);

  const withCounts = await attachReviewCounts(rows);
  const items = withCounts.map((u) => shapeUserForActor(u, actor));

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

// ---------- GET /api/admin/users/:id ----------
export async function getAdminUserDetail(actor: AuthUser, userId: string) {
  const [user] = await db
    .select(userBaseColumns)
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");

  const [[revStats], [colStats], [wishStats], recentLogs] = await Promise.all([
    db
      .select({
        reviewCount: sql<number>`count(*)::int`,
        hiddenReviewCount: sql<number>`count(*) filter (where ${reviews.moderationStatus} = 'hidden')::int`,
      })
      .from(reviews)
      .where(eq(reviews.userId, userId)),
    db
      .select({ collectionCount: sql<number>`count(*)::int` })
      .from(collections)
      .where(eq(collections.userId, userId)),
    db
      .select({ wishlistCount: sql<number>`count(*)::int` })
      .from(wishlists)
      .where(eq(wishlists.userId, userId)),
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
        and(eq(moderationLogs.targetType, "user"), eq(moderationLogs.targetId, userId))
      )
      .orderBy(desc(moderationLogs.createdAt))
      .limit(10),
  ]);

  return {
    ...shapeUserForActor(user, actor),
    reviewCount: revStats?.reviewCount ?? 0,
    hiddenReviewCount: revStats?.hiddenReviewCount ?? 0,
    stats: {
      reviews: revStats?.reviewCount ?? 0,
      hiddenReviews: revStats?.hiddenReviewCount ?? 0,
      collection: colStats?.collectionCount ?? 0,
      wishlist: wishStats?.wishlistCount ?? 0,
    },
    recentModerationLogs: recentLogs,
  };
}

// ---------- PATCH /api/admin/users/:id/status ----------
export async function changeUserStatus(
  actor: AuthUser,
  targetId: string,
  input: ChangeUserStatusInput
) {
  await db.transaction(async (tx) => {
    // Kunci baris target + seluruh admin aktif dengan urutan ID konsisten untuk mencegah deadlock & race LAST_ADMIN
    const lockedRows = await tx
      .select({ id: users.id, role: users.role, status: users.status })
      .from(users)
      .where(
        or(
          eq(users.id, targetId),
          and(eq(users.role, "admin"), eq(users.status, "active"))
        )
      )
      .orderBy(asc(users.id))
      .for("update");

    const target = lockedRows.find((r) => r.id === targetId);
    if (!target) throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");

    const decision = canChangeUserStatus({ actor, target, newStatus: input.status });
    if (!decision.ok) {
      throw new AppError(decision.status, decision.message, decision.code);
    }

    const activeAdminIds = lockedRows
      .filter((r) => r.role === "admin" && r.status === "active")
      .map((r) => r.id);

    if (
      wouldRemoveLastActiveAdmin({
        target,
        newStatus: input.status,
        activeAdminIds,
      })
    ) {
      throw new AppError(
        409,
        "Tidak dapat menonaktifkan satu-satunya admin yang masih aktif",
        "LAST_ADMIN"
      );
    }

    await tx
      .update(users)
      .set({ status: input.status, updatedAt: new Date() })
      .where(eq(users.id, targetId));

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "user",
      targetId,
      action: "user.status_change",
      reason: input.reason,
      metadata: buildLogMetadata({
        action: "user.status_change",
        from: target.status,
        to: input.status,
      }),
    });
  });

  return getAdminUserDetail(actor, targetId);
}

// ---------- PATCH /api/admin/users/:id/role ----------
export async function changeUserRole(
  actor: AuthUser,
  targetId: string,
  input: ChangeUserRoleInput
) {
  await db.transaction(async (tx) => {
    const lockedRows = await tx
      .select({ id: users.id, role: users.role, status: users.status })
      .from(users)
      .where(
        or(
          eq(users.id, targetId),
          and(eq(users.role, "admin"), eq(users.status, "active"))
        )
      )
      .orderBy(asc(users.id))
      .for("update");

    const target = lockedRows.find((r) => r.id === targetId);
    if (!target) throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");

    const decision = canChangeUserRole({ actor, target, newRole: input.role });
    if (!decision.ok) {
      throw new AppError(decision.status, decision.message, decision.code);
    }

    const activeAdminIds = lockedRows
      .filter((r) => r.role === "admin" && r.status === "active")
      .map((r) => r.id);

    if (
      wouldRemoveLastActiveAdmin({
        target,
        newRole: input.role,
        activeAdminIds,
      })
    ) {
      throw new AppError(
        409,
        "Tidak dapat menurunkan role satu-satunya admin yang masih aktif",
        "LAST_ADMIN"
      );
    }

    await tx
      .update(users)
      .set({ role: input.role, updatedAt: new Date() })
      .where(eq(users.id, targetId));

    await tx.insert(moderationLogs).values({
      adminId: actor.id,
      targetType: "user",
      targetId,
      action: "user.role_change",
      reason: input.reason,
      metadata: buildLogMetadata({
        action: "user.role_change",
        from: target.role,
        to: input.role,
      }),
    });
  });

  return getAdminUserDetail(actor, targetId);
}