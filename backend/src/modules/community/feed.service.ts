import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  collections,
  follows,
  releases,
  reviewLikes,
  reviews,
  users,
} from "../../db/schema";
import { AppError } from "../../middleware/error";
import type { AuthUser } from "../../types/express";
import { getAlbumSummaries } from "../albums/albums.service";
import {
  computeCuratorScore,
  decodeFeedCursor,
  mergeAndSliceFeed,
  type FeedCursorPayload,
} from "./community.helpers";
import type { CommunityFeedQuery, TopCuratorsQuery } from "./community.validators";
import { getFollowingSet } from "./follows.service";
import { getReviewEngagementMap } from "./likes.service";

type FeedCandidate =
  | {
      kind: "review";
      rawId: string;
      activityAt: Date;
      albumId: string;
      actor: {
        id: string;
        username: string;
        displayName: string | null;
        avatarUrl: string | null;
      };
      rating: string;
      body: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  | {
      kind: "collection";
      rawId: string;
      activityAt: Date;
      albumId: string;
      actor: {
        id: string;
        username: string;
        displayName: string | null;
        avatarUrl: string | null;
      };
      collectionStatus: "owned" | "listened";
      releaseId: string | null;
      addedAt: Date;
    };

// Predicate keyset lintas-tabel dengan urutan global (activityAt DESC, kindRank DESC, id DESC)
// di mana kindRank('review') = 2 dan kindRank('collection') = 1.
function buildReviewCursorCondition(
  tsExpr: SQL,
  cursor: FeedCursorPayload
): SQL {
  const cursorDate = new Date(cursor.t);
  if (cursor.k === "review") {
    return sql`(${tsExpr} < ${cursorDate} or (${tsExpr} = ${cursorDate} and ${reviews.id} < ${cursor.id}))`;
  }
  // Cursor terakhir adalah 'collection' (rank 1): semua 'review' (rank 2) pada timestamp yang sama
  // sudah lewat di halaman sebelumnya, sehingga hanya ambil review dengan timestamp < cursorDate.
  return sql`${tsExpr} < ${cursorDate}`;
}

function buildCollectionCursorCondition(
  tsExpr: SQL,
  cursor: FeedCursorPayload
): SQL {
  const cursorDate = new Date(cursor.t);
  if (cursor.k === "review") {
    // Cursor terakhir adalah 'review' (rank 2): semua 'collection' (rank 1) pada timestamp yang sama
    // belum tampil dan berhak masuk halaman berikutnya (<= cursorDate).
    return sql`${tsExpr} <= ${cursorDate}`;
  }
  return sql`(${tsExpr} < ${cursorDate} or (${tsExpr} = ${cursorDate} and ${collections.id} < ${cursor.id}))`;
}

// ---------- GET /api/community/feed ----------
export async function getCommunityFeed(
  viewer: AuthUser | undefined,
  q: CommunityFeedQuery
) {
  if (q.tab === "following" && !viewer) {
    throw new AppError(401, "Silakan login terlebih dahulu", "UNAUTHENTICATED");
  }

  // Validasi cursor lebih awal supaya cursor rusak langsung ditolak 422 meski tab following kosong
  const cursor = q.cursor ? decodeFeedCursor(q.cursor) : null;

  let followedUserIds: string[] | null = null;
  if (q.tab === "following") {
    const followedRows = await db
      .select({ followingId: follows.followingId })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followingId))
      .where(and(eq(follows.followerId, viewer!.id), eq(users.status, "active")));

    followedUserIds = followedRows.map((r) => r.followingId);
    if (followedUserIds.length === 0) {
      return {
        data: [],
        meta: {
          tab: q.tab,
          type: q.type,
          limit: q.limit,
          nextCursor: null,
          hasMore: false,
        },
      };
    }
  }

  const fetchLimit = q.limit + 1;

  // Samakan presisi timestamptz PostgreSQL (mikrodetik) ke milidetik JS Date.toISOString()
  // agar cursor pagination tidak pernah melompati atau menduplikasi baris!
  const revActivityExpr = sql<Date>`date_trunc('milliseconds', ${reviews.createdAt})`;
  const colActivityExpr = sql<Date>`date_trunc('milliseconds', ${collections.addedAt})`;

  const includeReviews = q.type === "all" || q.type === "review";
  const includeCollections = q.type === "all" || q.type === "collection";

  const [rawReviews, rawCollections] = await Promise.all([
    includeReviews
      ? (() => {
          const conds: SQL[] = [
            eq(reviews.visibility, "public"),
            eq(reviews.moderationStatus, "published"),
            eq(users.status, "active"),
            eq(users.profileVisibility, "public"),
          ];
          if (followedUserIds) {
            conds.push(inArray(reviews.userId, followedUserIds));
          }
          if (cursor) {
            conds.push(buildReviewCursorCondition(revActivityExpr, cursor));
          }
          return db
            .select({
              id: reviews.id,
              albumId: reviews.albumId,
              rating: reviews.rating,
              body: reviews.body,
              createdAt: reviews.createdAt,
              updatedAt: reviews.updatedAt,
              activityAt: revActivityExpr,
              actor: {
                id: users.id,
                username: users.username,
                displayName: users.displayName,
                avatarUrl: users.avatarUrl,
              },
            })
            .from(reviews)
            .innerJoin(users, eq(users.id, reviews.userId))
            .where(and(...conds))
            .orderBy(sql`${revActivityExpr} desc`, desc(reviews.id))
            .limit(fetchLimit);
        })()
      : Promise.resolve([]),

    includeCollections
      ? (() => {
          // PRIVASI KETAT: wajib status='active', profile_visibility='public', DAN collection_visibility='public'
          const conds: SQL[] = [
            eq(users.status, "active"),
            eq(users.profileVisibility, "public"),
            eq(users.collectionVisibility, "public"),
          ];
          if (followedUserIds) {
            conds.push(inArray(collections.userId, followedUserIds));
          }
          if (cursor) {
            conds.push(buildCollectionCursorCondition(colActivityExpr, cursor));
          }
          return db
            .select({
              id: collections.id,
              albumId: collections.albumId,
              releaseId: collections.releaseId,
              status: collections.status,
              addedAt: collections.addedAt,
              activityAt: colActivityExpr,
              actor: {
                id: users.id,
                username: users.username,
                displayName: users.displayName,
                avatarUrl: users.avatarUrl,
              },
            })
            .from(collections)
            .innerJoin(users, eq(users.id, collections.userId))
            .where(and(...conds))
            .orderBy(sql`${colActivityExpr} desc`, desc(collections.id))
            .limit(fetchLimit);
        })()
      : Promise.resolve([]),
  ]);

  const reviewCandidates: FeedCandidate[] = rawReviews.map((r) => ({
    kind: "review",
    rawId: r.id,
    activityAt: new Date(r.activityAt),
    albumId: r.albumId,
    actor: r.actor,
    rating: r.rating,
    body: r.body,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  const collectionCandidates: FeedCandidate[] = rawCollections.map((c) => ({
    kind: "collection",
    rawId: c.id,
    activityAt: new Date(c.activityAt),
    albumId: c.albumId,
    actor: c.actor,
    collectionStatus: c.status,
    releaseId: c.releaseId,
    addedAt: c.addedAt,
  }));

  const sliced = mergeAndSliceFeed(reviewCandidates, collectionCandidates, q.limit);

  if (sliced.items.length === 0) {
    return {
      data: [],
      meta: {
        tab: q.tab,
        type: q.type,
        limit: q.limit,
        nextCursor: null,
        hasMore: false,
      },
    };
  }

  // Single batch hydration untuk seluruh item halaman ini (tanpa N+1!)
  const uniqueAlbumIds = [...new Set(sliced.items.map((i) => i.albumId))];
  const reviewItemIds = sliced.items
    .filter((i): i is Extract<FeedCandidate, { kind: "review" }> => i.kind === "review")
    .map((i) => i.rawId);
  const releaseIds = [
    ...new Set(
      sliced.items.flatMap((i) =>
        i.kind === "collection" && i.releaseId ? [i.releaseId] : []
      )
    ),
  ];

  const [albumSummaries, engagementMap, releaseRows] = await Promise.all([
    getAlbumSummaries(uniqueAlbumIds),
    getReviewEngagementMap(reviewItemIds, viewer?.id),
    releaseIds.length
      ? db
          .select({
            id: releases.id,
            title: releases.title,
            format: releases.format,
            country: releases.country,
          })
          .from(releases)
          .where(inArray(releases.id, releaseIds))
      : Promise.resolve([]),
  ]);

  const releaseMap = new Map(releaseRows.map((r) => [r.id, r]));

  const data = sliced.items.map((item) => {
    const album = albumSummaries.get(item.albumId) ?? null;

    if (item.kind === "review") {
      const eng = engagementMap.get(item.rawId) ?? {
        likeCount: 0,
        commentCount: 0,
        likedByMe: false,
      };
      return {
        id: `review:${item.rawId}`,
        type: "review" as const,
        activityAt: item.activityAt.toISOString(),
        actor: item.actor,
        album,
        review: {
          id: item.rawId,
          rating: Number(item.rating),
          body: item.body,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          likeCount: eng.likeCount,
          commentCount: eng.commentCount,
          likedByMe: eng.likedByMe,
        },
      };
    }

    return {
      id: `collection:${item.rawId}`,
      type: "collection_log" as const,
      activityAt: item.activityAt.toISOString(),
      actor: item.actor,
      album,
      collection: {
        id: item.rawId,
        status: item.collectionStatus,
        addedAt: item.addedAt,
        release: item.releaseId ? (releaseMap.get(item.releaseId) ?? null) : null,
      },
    };
  });

  return {
    data,
    meta: {
      tab: q.tab,
      type: q.type,
      limit: q.limit,
      nextCursor: sliced.nextCursor,
      hasMore: sliced.hasMore,
    },
  };
}

// ---------- GET /api/community/top-curators ----------
export async function getTopCurators(
  viewer: AuthUser | undefined,
  q: TopCuratorsQuery
) {
  // Jalankan 5 agregasi terpisah secara paralel — 100% bebas perkalian JOIN kartesian!
  const [publicUsers, revCounts, likeCounts, colCounts, followerCounts] =
    await Promise.all([
      db
        .select({
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
          bio: users.bio,
          location: users.location,
          collectionVisibility: users.collectionVisibility,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(and(eq(users.status, "active"), eq(users.profileVisibility, "public"))),

      db
        .select({
          userId: reviews.userId,
          count: sql<number>`count(*)::int`,
        })
        .from(reviews)
        .where(and(eq(reviews.visibility, "public"), eq(reviews.moderationStatus, "published")))
        .groupBy(reviews.userId),

      // Likes yang diterima pada review public + published milik user (dari liker yang active)
      db
        .select({
          authorId: reviews.userId,
          count: sql<number>`count(*)::int`,
        })
        .from(reviewLikes)
        .innerJoin(reviews, eq(reviews.id, reviewLikes.reviewId))
        .innerJoin(users, eq(users.id, reviewLikes.userId))
        .where(
          and(
            eq(reviews.visibility, "public"),
            eq(reviews.moderationStatus, "published"),
            eq(users.status, "active")
          )
        )
        .groupBy(reviews.userId),

      db
        .select({
          userId: collections.userId,
          count: sql<number>`count(*)::int`,
        })
        .from(collections)
        .groupBy(collections.userId),

      db
        .select({
          targetId: follows.followingId,
          count: sql<number>`count(*)::int`,
        })
        .from(follows)
        .innerJoin(users, eq(users.id, follows.followerId))
        .where(eq(users.status, "active"))
        .groupBy(follows.followingId),
    ]);

  const revMap = new Map(revCounts.map((r) => [r.userId, r.count]));
  const likeMap = new Map(likeCounts.map((l) => [l.authorId, l.count]));
  const colMap = new Map(colCounts.map((c) => [c.userId, c.count]));
  const folMap = new Map(followerCounts.map((f) => [f.targetId, f.count]));

  const scored = publicUsers.map((u) => {
    const stats = {
      reviewCount: revMap.get(u.id) ?? 0,
      likesReceived: likeMap.get(u.id) ?? 0,
      followerCount: folMap.get(u.id) ?? 0,
      // Hormati collection_visibility: jika 'private', jangan bocorkan jumlah koleksinya!
      collectionCount: u.collectionVisibility === "public" ? (colMap.get(u.id) ?? 0) : 0,
    };
    return {
      user: u,
      stats,
      score: computeCuratorScore(stats),
    };
  });

  const activePool = scored.some((s) => s.score > 0)
    ? scored.filter((s) => s.score > 0)
    : scored;

  activePool.sort(
    (a, b) =>
      b.score - a.score ||
      b.stats.followerCount - a.stats.followerCount ||
      b.stats.reviewCount - a.stats.reviewCount ||
      b.user.createdAt.getTime() - a.user.createdAt.getTime() ||
      a.user.id.localeCompare(b.user.id)
  );

  const topSlice = activePool.slice(0, q.limit);
  const followingSet = await getFollowingSet(
    viewer?.id,
    topSlice.map((x) => x.user.id)
  );

  return topSlice.map(({ user: u, stats, score }) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    location: u.location,
    score,
    isFollowing: followingSet.has(u.id),
    stats,
  }));
}