import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import { follows, users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { resolveProfileAccess } from "../profile/profile.logic";
import type { OffsetPageQuery } from "./community.validators";

const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

// Hitung hanya follower yang akunnya masih active
export async function countActiveFollowers(targetUserId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(follows)
    .innerJoin(users, eq(users.id, follows.followerId))
    .where(and(eq(follows.followingId, targetUserId), eq(users.status, "active")));
  return row.n;
}

// Hitung hanya akun active yang di-follow oleh user ini
export async function countActiveFollowing(targetUserId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(follows)
    .innerJoin(users, eq(users.id, follows.followingId))
    .where(and(eq(follows.followerId, targetUserId), eq(users.status, "active")));
  return row.n;
}

// Dipakai oleh profile.service.ts (GET /api/users/:username)
export async function getProfileFollowMeta(ownerId: string, viewerId?: string) {
  const checkFollowing = Boolean(viewerId && viewerId !== ownerId);

  const [followerCount, followingCount, followRow] = await Promise.all([
    countActiveFollowers(ownerId),
    countActiveFollowing(ownerId),
    checkFollowing
      ? db
          .select({ followerId: follows.followerId })
          .from(follows)
          .where(and(eq(follows.followerId, viewerId!), eq(follows.followingId, ownerId)))
          .limit(1)
      : Promise.resolve([]),
  ]);

  return {
    followerCount,
    followingCount,
    isFollowing: followRow.length > 0,
  };
}

// Batch helper anti N+1 untuk menandai isFollowing pada list user / Top Curators
export async function getFollowingSet(
  viewerId: string | undefined,
  targetUserIds: string[]
): Promise<Set<string>> {
  if (!viewerId || targetUserIds.length === 0) return new Set();
  const uniqueIds = [...new Set(targetUserIds.filter((id) => id !== viewerId))];
  if (uniqueIds.length === 0) return new Set();

  const rows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(and(eq(follows.followerId, viewerId), inArray(follows.followingId, uniqueIds)));

  return new Set(rows.map((r) => r.followingId));
}

// ---------- POST /api/users/:username/follow ----------
export async function followUser(actor: AuthUser, targetUsername: string) {
  const [target] = await db
    .select({
      id: users.id,
      username: users.username,
      status: users.status,
    })
    .from(users)
    .where(eq(users.username, targetUsername))
    .limit(1);

  if (!target || target.status !== "active") {
    throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");
  }

  if (target.id === actor.id) {
    throw new AppError(400, "Kamu tidak dapat mem-follow akunmu sendiri", "CANNOT_FOLLOW_SELF");
  }

  const [inserted] = await db
    .insert(follows)
    .values({
      followerId: actor.id,
      followingId: target.id,
    })
    .onConflictDoNothing({ target: [follows.followerId, follows.followingId] })
    .returning({ followerId: follows.followerId });

  const followerCount = await countActiveFollowers(target.id);

  return {
    created: Boolean(inserted),
    data: {
      userId: target.id,
      username: target.username,
      following: true,
      followerCount,
    },
  };
}

// ---------- DELETE /api/users/:username/follow ----------
export async function unfollowUser(actor: AuthUser, targetUsername: string) {
  const [target] = await db
    .select({
      id: users.id,
      username: users.username,
    })
    .from(users)
    .where(eq(users.username, targetUsername))
    .limit(1);

  if (!target) {
    throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");
  }

  if (target.id === actor.id) {
    throw new AppError(400, "Tidak dapat melakukan unfollow pada diri sendiri", "CANNOT_FOLLOW_SELF");
  }

  await db
    .delete(follows)
    .where(and(eq(follows.followerId, actor.id), eq(follows.followingId, target.id)));

  const followerCount = await countActiveFollowers(target.id);

  return {
    userId: target.id,
    username: target.username,
    following: false,
    followerCount,
  };
}

async function findTargetAndCheckAccess(username: string, viewer: AuthUser | undefined) {
  const [owner] = await db
    .select({
      id: users.id,
      username: users.username,
      status: users.status,
      profileVisibility: users.profileVisibility,
      collectionVisibility: users.collectionVisibility,
    })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  if (!owner) throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");

  const acc = resolveProfileAccess({ viewer, owner });
  if (acc.access === "hidden") {
    throw new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");
  }
  if (acc.access === "restricted") {
    throw new AppError(403, "Profil ini bersifat privat", "PROFILE_PRIVATE");
  }

  return owner;
}

// ---------- GET /api/users/:username/followers ----------
export async function listFollowers(
  username: string,
  viewer: AuthUser | undefined,
  q: OffsetPageQuery
) {
  const owner = await findTargetAndCheckAccess(username, viewer);
  const where = and(eq(follows.followingId, owner.id), eq(users.status, "active"));

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        location: users.location,
        followedAt: follows.createdAt,
      })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followerId))
      .where(where)
      .orderBy(desc(follows.createdAt), asc(users.id))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followerId))
      .where(where),
  ]);

  const followingSet = await getFollowingSet(
    viewer?.id,
    rows.map((r) => r.id)
  );

  const items = rows.map((r) => ({
    ...r,
    isFollowing: followingSet.has(r.id),
  }));

  return { items, meta: pageMeta(q.page, q.limit, total) };
}

// ---------- GET /api/users/:username/following ----------
export async function listFollowing(
  username: string,
  viewer: AuthUser | undefined,
  q: OffsetPageQuery
) {
  const owner = await findTargetAndCheckAccess(username, viewer);
  const where = and(eq(follows.followerId, owner.id), eq(users.status, "active"));

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        location: users.location,
        followedAt: follows.createdAt,
      })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followingId))
      .where(where)
      .orderBy(desc(follows.createdAt), asc(users.id))
      .limit(q.limit)
      .offset((q.page - 1) * q.limit),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followingId))
      .where(where),
  ]);

  const followingSet = await getFollowingSet(
    viewer?.id,
    rows.map((r) => r.id)
  );

  const items = rows.map((r) => ({
    ...r,
    isFollowing: followingSet.has(r.id),
  }));

  return { items, meta: pageMeta(q.page, q.limit, total) };
}