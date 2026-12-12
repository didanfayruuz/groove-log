import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  albumGenres,
  collections,
  follows,
  genres,
  reviews,
  userAvatars,
  users,
  wishlists,
} from "../../db/schema";
import { isUniqueViolation } from "../../lib/db-errors";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { getProfileFollowMeta } from "../community/follows.service";
import { listCollection } from "../library/library.service";
import type { CollectionQuery } from "../library/library.validators";
import {
  buildTopGenres,
  isReservedUsername,
  normalizeUserSearchKeyword,
  resolveProfileAccess,
  usernameCooldown,
} from "./profile.logic";
import type { SearchUsersQuery, UpdateProfileInput } from "./profile.validators";

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

// Hanya kolom yang aman. TIDAK ada email maupun passwordHash.
const ownerColumns = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
  bio: users.bio,
  location: users.location,
  avatarUrl: users.avatarUrl,
  createdAt: users.createdAt,
  profileVisibility: users.profileVisibility,
  collectionVisibility: users.collectionVisibility,
  status: users.status,
};

type OwnerRow = Pick<
  typeof users.$inferSelect,
  | "id"
  | "username"
  | "displayName"
  | "bio"
  | "location"
  | "avatarUrl"
  | "createdAt"
  | "profileVisibility"
  | "collectionVisibility"
  | "status"
>;

const notFound = () => new AppError(404, "User tidak ditemukan", "USER_NOT_FOUND");

async function countReviews(ownerId: string, publicOnly: boolean) {
  const where = publicOnly
    ? and(
        eq(reviews.userId, ownerId),
        eq(reviews.moderationStatus, "published"),
        eq(reviews.visibility, "public")
      )
    : eq(reviews.userId, ownerId);
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(where);
  return row.n;
}

async function countCollection(ownerId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(collections)
    .where(eq(collections.userId, ownerId));
  return row.n;
}

async function countWishlist(ownerId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(wishlists)
    .where(eq(wishlists.userId, ownerId));
  return row.n;
}

// Album distinct di koleksi x genre-nya. selectDistinct memastikan satu album yang tercatat
// dua kali (level album dan level edisi) hanya menyumbang sekali.
async function loadGenreRows(ownerId: string) {
  return db
    .selectDistinct({ albumId: collections.albumId, genre: genres.name })
    .from(collections)
    .innerJoin(albumGenres, eq(albumGenres.albumId, collections.albumId))
    .innerJoin(genres, eq(genres.id, albumGenres.genreId))
    .where(eq(collections.userId, ownerId));
}

async function buildProfilePayload(owner: OwnerRow, viewer: AuthUser | undefined) {
  const acc = resolveProfileAccess({ viewer, owner });
  if (acc.access === "hidden") throw notFound();

  const base = {
    id: owner.id,
    username: owner.username,
    displayName: owner.displayName,
    avatarUrl: owner.avatarUrl,
    joinedAt: owner.createdAt.toISOString(),
  };

  if (acc.access === "restricted") {
    return {
      ...base,
      bio: null,
      location: null,
      isOwner: false,
      access: "restricted" as const,
      profileVisibility: null,
      collectionVisibility: null,
      followerCount: null,
      followingCount: null,
      isFollowing: false,
      stats: null,
      topGenres: null,
    };
  }

  const privileged = acc.isOwner || acc.isStaff;
  const [reviewCount, collectionCount, wishlistCount, genreRows, followMeta] = await Promise.all([
    countReviews(owner.id, !privileged),
    acc.canSeeCollection ? countCollection(owner.id) : Promise.resolve(null),
    acc.canSeeWishlist ? countWishlist(owner.id) : Promise.resolve(null),
    acc.canSeeCollection ? loadGenreRows(owner.id) : Promise.resolve(null),
    getProfileFollowMeta(owner.id, viewer?.id),
  ]);

  return {
    ...base,
    bio: owner.bio,
    location: owner.location,
    isOwner: acc.isOwner,
    access: "full" as const,
    profileVisibility: acc.canSeeVisibilityFlags ? owner.profileVisibility : null,
    collectionVisibility: acc.canSeeVisibilityFlags ? owner.collectionVisibility : null,
    // status hanya muncul untuk staf (moderasi)
    ...(acc.isStaff ? { status: owner.status } : {}),
    followerCount: followMeta.followerCount,
    followingCount: followMeta.followingCount,
    isFollowing: followMeta.isFollowing,
    stats: {
      reviews: reviewCount,
      collection: collectionCount,
      wishlist: wishlistCount,
      followers: followMeta.followerCount,
      following: followMeta.followingCount,
    },
    topGenres: genreRows ? buildTopGenres(genreRows) : null,
  };
}

async function findOwnerByUsername(username: string): Promise<OwnerRow> {
  const [owner] = await db
    .select(ownerColumns)
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (!owner) throw notFound();
  return owner;
}

// ======================= GET /users/search =======================
export async function searchPublicUsers(query: SearchUsersQuery) {
  const keyword = normalizeUserSearchKeyword(query.q);
  if (!keyword) return [];

  const escaped = escapeLike(keyword);
  const containsPattern = `%${escaped}%`;
  const prefixPattern = `${escaped}%`;
  const exactLower = keyword.toLowerCase();

  // Hanya akun active dan hanya field publik yang aman (tanpa email/passwordHash/koleksi).
  const matchedUsers = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      bio: users.bio,
      profileVisibility: users.profileVisibility,
    })
    .from(users)
    .where(
      and(
        eq(users.status, "active"),
        sql`(${users.username} ilike ${containsPattern} or coalesce(${users.displayName}, '') ilike ${containsPattern})`
      )
    )
    .orderBy(
      sql`case
        when lower(${users.username}) = ${exactLower} then 0
        when ${users.username} ilike ${prefixPattern} then 1
        when coalesce(${users.displayName}, '') ilike ${prefixPattern} then 2
        else 3
      end`,
      asc(users.username)
    )
    .limit(query.limit);

  if (matchedUsers.length === 0) return [];

  const userIds = matchedUsers.map((u) => u.id);

  const [reviewCounts, followerCounts] = await Promise.all([
    db
      .select({
        userId: reviews.userId,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(
        and(
          inArray(reviews.userId, userIds),
          eq(reviews.moderationStatus, "published"),
          eq(reviews.visibility, "public")
        )
      )
      .groupBy(reviews.userId),
    db
      .select({
        userId: follows.followingId,
        count: sql<number>`count(*)::int`,
      })
      .from(follows)
      .where(inArray(follows.followingId, userIds))
      .groupBy(follows.followingId),
  ]);

  const reviewCountMap = new Map(reviewCounts.map((r) => [r.userId, r.count]));
  const followerCountMap = new Map(followerCounts.map((f) => [f.userId, f.count]));

  return matchedUsers.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.profileVisibility === "public" ? u.bio : null,
    reviewCount: reviewCountMap.get(u.id) ?? 0,
    followerCount: followerCountMap.get(u.id) ?? 0,
  }));
}

// ======================= GET /users/:username =======================
export async function getProfile(username: string, viewer: AuthUser | undefined) {
  const owner = await findOwnerByUsername(username);
  return buildProfilePayload(owner, viewer);
}

// ======================= GET /users/:username/collection =======================
export async function getUserCollection(
  username: string,
  viewer: AuthUser | undefined,
  q: CollectionQuery
) {
  const owner = await findOwnerByUsername(username);
  const acc = resolveProfileAccess({ viewer, owner });

  if (acc.access === "hidden") throw notFound();
  if (acc.access === "restricted") {
    throw new AppError(403, "Profil ini bersifat privat", "PROFILE_PRIVATE");
  }
  if (!acc.canSeeCollection) {
    throw new AppError(403, "Koleksi ini bersifat privat", "COLLECTION_PRIVATE");
  }

  // Memakai ulang listCollection milik modul library (wishlist tidak ikut sama sekali).
  const { items, meta } = await listCollection(owner.id, q);
  if (acc.isOwner) return { items, meta };

  // Untuk orang lain: catatan pribadi disembunyikan, dan rating hanya dari review yang
  // published + public. (listCollection mengambil rating dari SEMUA review milik pemilik.)
  const albumIds = [...new Set(items.flatMap((i) => (i.album ? [i.album.id] : [])))];
  const publicRatings = albumIds.length
    ? await db
        .select({ albumId: reviews.albumId, rating: reviews.rating })
        .from(reviews)
        .where(
          and(
            eq(reviews.userId, owner.id),
            inArray(reviews.albumId, albumIds),
            eq(reviews.moderationStatus, "published"),
            eq(reviews.visibility, "public")
          )
        )
    : [];
  const ratingMap = new Map(publicRatings.map((r) => [r.albumId, Number(r.rating)]));

  return {
    items: items.map((i) => ({
      ...i,
      note: null,
      myRating: i.album ? (ratingMap.get(i.album.id) ?? null) : null,
    })),
    meta,
  };
}

// ======================= PATCH /me/profile =======================
export async function updateProfile(viewer: AuthUser, input: UpdateProfileInput) {
  const [current] = await db
    .select({ ...ownerColumns, usernameChangedAt: users.usernameChangedAt })
    .from(users)
    .where(eq(users.id, viewer.id))
    .limit(1);
  if (!current) throw notFound();

  const patch: Partial<typeof users.$inferInsert> = {};
  if (input.displayName !== undefined) patch.displayName = input.displayName;
  if (input.bio !== undefined) patch.bio = input.bio;
  if (input.location !== undefined) patch.location = input.location;
  // PENTING: cek `!== undefined` supaya partial PATCH (mis. hanya kirim `{ bio }`)
  // tidak pernah menghapus avatarUrl yang sudah tersimpan!
  if (input.avatarUrl !== undefined) patch.avatarUrl = input.avatarUrl;
  if (input.profileVisibility !== undefined) patch.profileVisibility = input.profileVisibility;
  if (input.collectionVisibility !== undefined) {
    patch.collectionVisibility = input.collectionVisibility;
  }

  // Username yang sama dengan sekarang diabaikan.
  if (input.username !== undefined && input.username !== current.username) {
    if (isReservedUsername(input.username)) {
      throw new AppError(422, "Username ini tidak tersedia", "USERNAME_RESERVED");
    }

    const cooldown = usernameCooldown(current.usernameChangedAt, new Date());
    if (!cooldown.allowed) {
      throw new AppError(
        409,
        "Username baru bisa diubah lagi setelah masa tunggu 30 hari",
        "USERNAME_COOLDOWN",
        { nextChangeAt: cooldown.nextChangeAt!.toISOString() }
      );
    }

    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, input.username))
      .limit(1);
    if (taken) throw new AppError(409, "Username sudah dipakai", "USERNAME_TAKEN");

    patch.username = input.username;
    patch.usernameChangedAt = new Date();
  }

  if (Object.keys(patch).length > 0) {
    patch.updatedAt = new Date();
    try {
      await db.transaction(async (tx) => {
        // Jika user mengganti/menghapus foto profil lewat avatarUrl teks,
        // bersihkan baris biner lama di user_avatars (bila pernah ada) agar tidak menyisakan blob yatim.
        if (input.avatarUrl !== undefined) {
          await tx.delete(userAvatars).where(eq(userAvatars.userId, viewer.id));
        }
        await tx.update(users).set(patch).where(eq(users.id, viewer.id));
      });
    } catch (err) {
      // Dua request bersamaan lolos pre-check: unique constraint jadi pengaman terakhir.
      if (isUniqueViolation(err)) {
        throw new AppError(409, "Username sudah dipakai", "USERNAME_TAKEN");
      }
      throw err;
    }
  }

  const [fresh] = await db
    .select(ownerColumns)
    .from(users)
    .where(eq(users.id, viewer.id))
    .limit(1);
  return buildProfilePayload(fresh, viewer);
}