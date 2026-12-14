// Fungsi murni modul Home / Landing: tanpa akses DB maupun jaringan agar deterministik & mudah diuji.

export const DEFAULT_GLOBAL_MEAN = 3.5;
export const DEFAULT_MIN_VOTES = 3;

const safeNonNegative = (n: number | null | undefined): number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;

// 1. Skor aktivitas berbobot untuk Today's Hits (review * 3 + collection * 2 + wishlist * 1)
export function computeActivityScore(args: {
  recentReviews: number;
  recentCollections: number;
  recentWishlists: number;
}): number {
  const r = safeNonNegative(args.recentReviews);
  const c = safeNonNegative(args.recentCollections);
  const w = safeNonNegative(args.recentWishlists);
  return r * 3 + c * 2 + w * 1;
}

// 2. Skor rating berbobot Bayesian: WR = (v / (v + m)) * R + (m / (v + m)) * C
export function computeBayesianScore(args: {
  averageRating: number | null | undefined;
  reviewCount: number;
  globalMean?: number | null;
  minVotes?: number;
}): number {
  const v = safeNonNegative(args.reviewCount);
  const R = args.averageRating;
  if (v === 0 || typeof R !== "number" || !Number.isFinite(R) || R <= 0) {
    return 0;
  }

  const C =
    typeof args.globalMean === "number" && Number.isFinite(args.globalMean) && args.globalMean > 0
      ? args.globalMean
      : DEFAULT_GLOBAL_MEAN;
  const m =
    typeof args.minVotes === "number" && Number.isFinite(args.minVotes) && args.minVotes >= 1
      ? args.minVotes
      : DEFAULT_MIN_VOTES;

  const wr = (v / (v + m)) * R + (m / (v + m)) * C;
  return Math.round(wr * 1_000_000) / 1_000_000;
}

// 3. Gabungkan daftar ID utama dengan berlapis daftar fallback tanpa duplikat
export function mergeIdsWithFallback(
  primaryIds: string[],
  fallbackLists: string[][],
  limit: number
): { ids: string[]; usedFallback: boolean } {
  if (limit <= 0) return { ids: [], usedFallback: false };

  const seen = new Set<string>();
  const ids: string[] = [];

  for (const id of primaryIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= limit) {
      return { ids, usedFallback: false };
    }
  }

  let addedFromFallback = 0;
  for (const list of fallbackLists) {
    for (const id of list) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
      addedFromFallback++;
      if (ids.length >= limit) {
        return { ids, usedFallback: addedFromFallback > 0 };
      }
    }
  }

  return { ids, usedFallback: addedFromFallback > 0 };
}

// 4. Pemilihan album Featured: prioritaskan cover, deskripsi, album inti, & rating;
//    hindari menduplikasi `excludeIds` (todaysHits) selama kandidat lain masih cukup.
export type FeaturedCandidate = {
  id: string;
  hasCover: boolean;
  hasDescription: boolean;
  isCoreAlbumOrEp: boolean;
  averageRating: number | null;
  reviewCount: number;
  createdAtMs: number;
};

function featuredQualityScore(c: FeaturedCandidate): number {
  let score = 0;
  if (c.hasCover) score += 100;
  if (c.isCoreAlbumOrEp) score += 40;
  if (c.hasDescription) score += 20;
  if (c.reviewCount > 0 && typeof c.averageRating === "number") {
    score += Math.round(c.averageRating * 10) + Math.min(c.reviewCount, 10) * 2;
  }
  return score;
}

export function selectFeaturedAlbumIds(
  candidates: FeaturedCandidate[],
  excludeIds: Iterable<string>,
  limit: number
): { ids: string[]; usedFallback: boolean } {
  if (limit <= 0 || candidates.length === 0) {
    return { ids: [], usedFallback: false };
  }

  const excluded = new Set(excludeIds);
  const uniqueById = new Map<string, FeaturedCandidate>();
  for (const c of candidates) {
    if (c.id && !uniqueById.has(c.id)) uniqueById.set(c.id, c);
  }

  const sorted = [...uniqueById.values()].sort((a, b) => {
    const scoreDiff = featuredQualityScore(b) - featuredQualityScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    const timeDiff = b.createdAtMs - a.createdAtMs;
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });

  // Kandidat ideal: punya cover & belum muncul di todaysHits
  const primary = sorted
    .filter((c) => c.hasCover && !excluded.has(c.id))
    .map((c) => c.id);

  // Fallback 1: belum muncul di todaysHits meski belum punya cover
  const nonExcludedNoCover = sorted
    .filter((c) => !c.hasCover && !excluded.has(c.id))
    .map((c) => c.id);

  // Fallback 2: terpaksa ambil dari yang sudah tampil di todaysHits bila total album di DB sedikit
  const reusedExcluded = sorted
    .filter((c) => excluded.has(c.id))
    .map((c) => c.id);

  return mergeIdsWithFallback(primary, [nonExcludedNoCover, reusedExcluded], limit);
}

// 5. Mapper baris review Home (pastikan rating bertipe number & author bersih tanpa data sensitif)
export type RawHomeReviewRow = {
  id: string;
  albumId: string;
  rating: string | number;
  body: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
};

export type AlbumSummaryLike = {
  id: string;
  title: string;
  coverUrl: string | null;
  fallbackCoverUrl?: string | null;
  releaseYear: number | null;
  artists: { id: string; name: string }[];
};

export type ReviewEngagement = {
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export function mapHomeReviewRow(
  row: RawHomeReviewRow,
  albumSummaries: ReadonlyMap<string, AlbumSummaryLike>,
  engagementMap: Map<string, ReviewEngagement> | null = null,
  viewerId?: string
) {
  const summary = albumSummaries.get(row.albumId);
  const engagement = engagementMap?.get(row.id) ?? {
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
  };

  return {
    id: row.id,
    rating: Number(row.rating),
    body: row.body,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.author.id,
      username: row.author.username,
      displayName: row.author.displayName,
      avatarUrl: row.author.avatarUrl,
    },
    album: summary
      ? {
          id: summary.id,
          title: summary.title,
          coverUrl: summary.coverUrl,
          fallbackCoverUrl: summary.fallbackCoverUrl ?? null,
          releaseYear: summary.releaseYear,
          artists: summary.artists,
        }
      : null,
    likeCount: engagement.likeCount,
    commentCount: engagement.commentCount,
    likedByMe: viewerId ? engagement.likedByMe : false,
  };
}