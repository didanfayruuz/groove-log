import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import { albums, collections, reviews, users, wishlists } from "../../db/schema";
import { getAlbumSummaries } from "../albums/albums.service";
import { getReviewEngagementMap } from "../community/likes.service";
import {
  computeActivityScore,
  computeBayesianScore,
  mapHomeReviewRow,
  mergeIdsWithFallback,
  selectFeaturedAlbumIds,
  type FeaturedCandidate,
} from "./home.ranking";
import type { HomeQuery } from "./home.validators";

const HITS_DAYS = 7;
const TOP_RATED_DAYS = 30;
const CANDIDATE_POOL_LIMIT = 80;

// Agregasi review valid (visibility='public', moderation_status='published', penulis active)
async function queryReviewStats(since?: Date) {
  const conditions = [
    eq(reviews.visibility, "public"),
    eq(reviews.moderationStatus, "published"),
    eq(users.status, "active"),
  ];
  if (since) conditions.push(gte(reviews.createdAt, since));

  return db
    .select({
      albumId: reviews.albumId,
      count: sql<number>`count(*)::int`,
      avg: sql<string | null>`avg(${reviews.rating})`,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(and(...conditions))
    .groupBy(reviews.albumId);
}

// Agregasi koleksi per album secara terpisah (mencegah ledakan perkalian JOIN kartesian!)
async function queryCollectionCounts(since?: Date) {
  const where = since ? gte(collections.addedAt, since) : undefined;
  return db
    .select({
      albumId: collections.albumId,
      count: sql<number>`count(*)::int`,
    })
    .from(collections)
    .where(where)
    .groupBy(collections.albumId);
}

// Agregasi wishlist per album secara terpisah
async function queryWishlistCounts(since?: Date) {
  const where = since ? gte(wishlists.addedAt, since) : undefined;
  return db
    .select({
      albumId: wishlists.albumId,
      count: sql<number>`count(*)::int`,
    })
    .from(wishlists)
    .where(where)
    .groupBy(wishlists.albumId);
}

export async function getHomeData(q: HomeQuery, viewerId?: string) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - HITS_DAYS * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - TOP_RATED_DAYS * 24 * 60 * 60 * 1000);

  // 1. Jalankan seluruh query agregat ringan & recentReviews secara paralel (murni DB lokal, tanpa MusicBrainz)
  const [
    rev7d,
    col7d,
    wish7d,
    rev30d,
    revAllTime,
    colAllTime,
    wishAllTime,
    albumPool,
    recentReviewRows,
  ] = await Promise.all([
    queryReviewStats(sevenDaysAgo),
    queryCollectionCounts(sevenDaysAgo),
    queryWishlistCounts(sevenDaysAgo),
    queryReviewStats(thirtyDaysAgo),
    queryReviewStats(),
    queryCollectionCounts(),
    queryWishlistCounts(),
    // Pool album terbaru/inti untuk Featured & fallback terakhir
    db
      .select({
        id: albums.id,
        coverUrl: albums.coverUrl,
        description: albums.description,
        primaryType: albums.primaryType,
        secondaryTypes: albums.secondaryTypes,
        createdAt: albums.createdAt,
      })
      .from(albums)
      .orderBy(
        // Utamakan album/EP inti di atas kompilasi/live saat fallback album terbaru
        sql`(${albums.secondaryTypes} is not null and cardinality(${albums.secondaryTypes}) = 0 and ${albums.primaryType} in ('Album', 'EP')) desc`,
        desc(albums.createdAt),
        albums.id
      )
      .limit(CANDIDATE_POOL_LIMIT),
    // Blok 4: Recent Reviews publik dari user aktif
    db
      .select({
        id: reviews.id,
        albumId: reviews.albumId,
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
      .where(
        and(
          eq(reviews.visibility, "public"),
          eq(reviews.moderationStatus, "published"),
          eq(users.status, "active")
        )
      )
      .orderBy(desc(reviews.createdAt), desc(reviews.id))
      .limit(q.reviewLimit),
  ]);

  const albumCreatedMap = new Map(albumPool.map((a) => [a.id, a.createdAt.getTime()]));
  const newestAlbumIds = albumPool.map((a) => a.id);

  // Lookup cepat statistik all-time untuk tie-breaker & Featured
  const allTimeRevMap = new Map(
    revAllTime.map((r) => [
      r.albumId,
      { count: r.count, avg: r.avg != null ? Number(r.avg) : null },
    ])
  );

  // Hitung rata-rata global seluruh review valid untuk prior Bayesian C
  let totalWeightedSum = 0;
  let totalVotes = 0;
  for (const r of revAllTime) {
    if (r.avg != null && r.count > 0) {
      totalWeightedSum += Number(r.avg) * r.count;
      totalVotes += r.count;
    }
  }
  const globalMean = totalVotes > 0 ? totalWeightedSum / totalVotes : null;

  // ---------- Blok 1: Today's Hits (7 hari -> fallback all-time -> fallback newest) ----------
  const rankByActivity = (
    rRows: { albumId: string; count: number }[],
    cRows: { albumId: string; count: number }[],
    wRows: { albumId: string; count: number }[]
  ): string[] => {
    const map = new Map<string, { r: number; c: number; w: number }>();
    const touch = (id: string) => {
      let cur = map.get(id);
      if (!cur) {
        cur = { r: 0, c: 0, w: 0 };
        map.set(id, cur);
      }
      return cur;
    };
    for (const x of rRows) touch(x.albumId).r = x.count;
    for (const x of cRows) touch(x.albumId).c = x.count;
    for (const x of wRows) touch(x.albumId).w = x.count;

    return [...map.entries()]
      .map(([albumId, v]) => ({
        albumId,
        score: computeActivityScore({
          recentReviews: v.r,
          recentCollections: v.c,
          recentWishlists: v.w,
        }),
        avg: allTimeRevMap.get(albumId)?.avg ?? -1,
        revCount: allTimeRevMap.get(albumId)?.count ?? 0,
        createdMs: albumCreatedMap.get(albumId) ?? 0,
      }))
      .filter((x) => x.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.avg - a.avg ||
          b.revCount - a.revCount ||
          b.createdMs - a.createdMs ||
          a.albumId.localeCompare(b.albumId)
      )
      .map((x) => x.albumId);
  };

  const hits7dIds = rankByActivity(rev7d, col7d, wish7d);
  const hitsAllTimeIds = rankByActivity(revAllTime, colAllTime, wishAllTime);
  const todaysHitsPick = mergeIdsWithFallback(
    hits7dIds,
    [hitsAllTimeIds, newestAlbumIds],
    q.albumLimit
  );

  // ---------- Blok 2: Featured (hindari duplikat dengan todaysHits selama album cukup) ----------
  const featuredCandidates: FeaturedCandidate[] = albumPool.map((a) => {
    const rev = allTimeRevMap.get(a.id);
    const isCore =
      Array.isArray(a.secondaryTypes) &&
      a.secondaryTypes.length === 0 &&
      (a.primaryType === "Album" || a.primaryType === "EP");
    return {
      id: a.id,
      hasCover: Boolean(a.coverUrl),
      hasDescription: Boolean(a.description?.trim()),
      isCoreAlbumOrEp: isCore,
      averageRating: rev?.avg ?? null,
      reviewCount: rev?.count ?? 0,
      createdAtMs: a.createdAt.getTime(),
    };
  });

  const featuredPick = selectFeaturedAlbumIds(
    featuredCandidates,
    todaysHitsPick.ids,
    q.albumLimit
  );

  // ---------- Blok 3: Top Rated This Month (30 hari Bayesian -> fallback all-time -> newest) ----------
  const rankByBayesian = (rows: { albumId: string; count: number; avg: string | null }[]) =>
    rows
      .filter((r) => r.count > 0 && r.avg != null)
      .map((r) => {
        const avgNum = Number(r.avg);
        return {
          albumId: r.albumId,
          bayesian: computeBayesianScore({
            averageRating: avgNum,
            reviewCount: r.count,
            globalMean,
          }),
          count: r.count,
          avg: avgNum,
        };
      })
      .sort(
        (a, b) =>
          b.bayesian - a.bayesian ||
          b.count - a.count ||
          b.avg - a.avg ||
          a.albumId.localeCompare(b.albumId)
      )
      .map((x) => x.albumId);

  const top30dIds = rankByBayesian(rev30d);
  const topAllTimeIds = rankByBayesian(revAllTime);
  const topRatedPick = mergeIdsWithFallback(
    top30dIds,
    [topAllTimeIds, newestAlbumIds],
    q.albumLimit
  );

  // ---------- 2. Single Batch Hydration lewat getAlbumSummaries ----------
  const uniqueAlbumIds = [
    ...new Set([
      ...todaysHitsPick.ids,
      ...featuredPick.ids,
      ...topRatedPick.ids,
      ...recentReviewRows.map((r) => r.albumId),
    ]),
  ];

  const summariesMap = await getAlbumSummaries(uniqueAlbumIds);

  // Hitung likeCount, commentCount, likedByMe untuk recentReviews
  const recentReviewIds = recentReviewRows.map((r) => r.id);
  const engagementMap = await getReviewEngagementMap(recentReviewIds, viewerId);

  const mapIdsToAlbums = (ids: string[]) =>
    ids
      .map((id) => summariesMap.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return {
    data: {
      todaysHits: mapIdsToAlbums(todaysHitsPick.ids),
      featured: mapIdsToAlbums(featuredPick.ids),
      topRatedThisMonth: mapIdsToAlbums(topRatedPick.ids),
      recentReviews: recentReviewRows.map((row) =>
        mapHomeReviewRow(row, summariesMap, engagementMap, viewerId)
      ),
    },
    meta: {
      generatedAt: now.toISOString(),
      windows: {
        hitsDays: HITS_DAYS,
        topRatedDays: TOP_RATED_DAYS,
      },
      fallbacks: {
        todaysHits: todaysHitsPick.usedFallback,
        featured: featuredPick.usedFallback,
        topRatedThisMonth: topRatedPick.usedFallback,
      },
    },
  };
}