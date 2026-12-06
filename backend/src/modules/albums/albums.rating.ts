// Helper murni distribusi rating album (0.5 s.d. 5.0 dengan interval 0.5).
// Tanpa akses DB/jaringan agar deterministik dan mudah diuji.

export const RATING_BUCKETS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

export type RatingBucketValue = (typeof RATING_BUCKETS)[number];

export interface RatingBreakdownItem {
  rating: RatingBucketValue;
  count: number;
}

export interface RawRatingCountRow {
  rating: string | number | null | undefined;
  count: string | number | null | undefined;
}

/**
 * Mengubah baris agregat SQL `GROUP BY reviews.rating` menjadi 10 bucket lengkap (0.5 -> 5).
 * Menangani nilai numeric PostgreSQL yang kembali sebagai string ("5.0", "4.5")
 * serta COUNT(*) yang dapat kembali sebagai string ("2") atau number (2).
 */
export function buildRatingBreakdown(
  rows: readonly RawRatingCountRow[]
): RatingBreakdownItem[] {
  const counts = new Map<number, number>();
  for (const bucket of RATING_BUCKETS) {
    counts.set(bucket, 0);
  }

  for (const row of rows) {
    if (row.rating === null || row.rating === undefined || row.rating === "") continue;
    if (row.count === null || row.count === undefined || row.count === "") continue;

    const ratingNum = Number(row.rating);
    const countNum = Number(row.count);

    if (!Number.isFinite(ratingNum) || !counts.has(ratingNum)) continue;
    if (!Number.isFinite(countNum) || countNum <= 0) continue;

    counts.set(ratingNum, (counts.get(ratingNum) ?? 0) + Math.trunc(countNum));
  }

  return RATING_BUCKETS.map((rating) => ({
    rating,
    count: counts.get(rating) ?? 0,
  }));
}

/**
 * Menghitung ulang { reviewCount, averageRating } dari array breakdown menggunakan
 * aritmetika bilangan bulat kelipatan setengah bintang (rating * 2) agar bebas
 * galat floating-point dan identik dengan SQL `ROUND(AVG(rating), 2)`.
 */
export function summarizeRatingBreakdown(
  breakdown: readonly { rating: number; count: number }[]
): { reviewCount: number; averageRating: number | null } {
  let totalCount = 0;
  let weightedHalfSteps = 0;

  for (const item of breakdown) {
    const c = Number(item.count);
    const r = Number(item.rating);
    if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(r) || r <= 0) continue;
    const intCount = Math.trunc(c);
    totalCount += intCount;
    weightedHalfSteps += Math.round(r * 2) * intCount;
  }

  if (totalCount === 0) {
    return { reviewCount: 0, averageRating: null };
  }

  const rawAvg = weightedHalfSteps / (2 * totalCount);
  const averageRating = Math.round((rawAvg + Number.EPSILON) * 100) / 100;
  return { reviewCount: totalCount, averageRating };
}