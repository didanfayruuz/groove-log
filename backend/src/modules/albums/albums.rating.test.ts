import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RATING_BUCKETS,
  buildRatingBreakdown,
  summarizeRatingBreakdown,
} from "./albums.rating";

test("RATING_BUCKETS: berisi tepat 10 nilai dari 0.5 sampai 5 dengan interval 0.5", () => {
  assert.deepEqual(RATING_BUCKETS, [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
});

test("buildRatingBreakdown: input kosong tetap mengembalikan 10 bucket dengan count 0", () => {
  const result = buildRatingBreakdown([]);
  assert.equal(result.length, 10);
  assert.deepEqual(result, [
    { rating: 0.5, count: 0 },
    { rating: 1, count: 0 },
    { rating: 1.5, count: 0 },
    { rating: 2, count: 0 },
    { rating: 2.5, count: 0 },
    { rating: 3, count: 0 },
    { rating: 3.5, count: 0 },
    { rating: 4, count: 0 },
    { rating: 4.5, count: 0 },
    { rating: 5, count: 0 },
  ]);
});

test("buildRatingBreakdown: menormalisasi string numeric Postgres ('5.0', '1.0', '4.5') dan string count", () => {
  const result = buildRatingBreakdown([
    { rating: "5.0", count: "2" },
    { rating: "4.5", count: "1" },
    { rating: "1.0", count: 3 },
    { rating: "0.5", count: "1" },
  ]);

  assert.deepEqual(result, [
    { rating: 0.5, count: 1 },
    { rating: 1, count: 3 },
    { rating: 1.5, count: 0 },
    { rating: 2, count: 0 },
    { rating: 2.5, count: 0 },
    { rating: 3, count: 0 },
    { rating: 3.5, count: 0 },
    { rating: 4, count: 0 },
    { rating: 4.5, count: 1 },
    { rating: 5, count: 2 },
  ]);

  for (const item of result) {
    assert.equal(typeof item.rating, "number");
    assert.equal(typeof item.count, "number");
  }
});

test("buildRatingBreakdown: menjumlahkan baris duplikat pada bucket yang sama tanpa menimpa", () => {
  const result = buildRatingBreakdown([
    { rating: "5", count: "2" },
    { rating: "5.0", count: 3 },
  ]);
  const fiveBucket = result.find((b) => b.rating === 5);
  assert.equal(fiveBucket?.count, 5);
});

test("buildRatingBreakdown: mengabaikan nilai di luar domain atau rusak secara defensif", () => {
  const result = buildRatingBreakdown([
    { rating: "0", count: 5 },
    { rating: "5.5", count: 2 },
    { rating: "6.0", count: 1 },
    { rating: "4.3", count: 2 },
    { rating: "bukan-angka", count: 3 },
    { rating: Number.NaN, count: 2 },
    { rating: null, count: 4 },
    { rating: "4.0", count: -3 },
    { rating: "4.0", count: "2" },
  ]);

  const total = result.reduce((sum, item) => sum + item.count, 0);
  assert.equal(total, 2);
  assert.equal(result.find((b) => b.rating === 4)?.count, 2);
});

test("summarizeRatingBreakdown: konsisten dengan reviewCount dan pembulatan 2 desimal", () => {
  // Kosong => reviewCount 0, averageRating null
  assert.deepEqual(summarizeRatingBreakdown(buildRatingBreakdown([])), {
    reviewCount: 0,
    averageRating: null,
  });

  // [3.5, 4.5, 5.0, 5.0] => jumlah 18 / 4 = 4.5
  const b1 = buildRatingBreakdown([
    { rating: "3.5", count: 1 },
    { rating: "4.5", count: 1 },
    { rating: "5.0", count: 2 },
  ]);
  const s1 = summarizeRatingBreakdown(b1);
  assert.deepEqual(s1, { reviewCount: 4, averageRating: 4.5 });
  assert.equal(
    b1.reduce((sum, item) => sum + item.count, 0),
    s1.reviewCount
  );

  // Kasus pembulatan berulang: [5.0, 5.0, 4.0] => 14 / 3 = 4.6666... => 4.67
  const b2 = buildRatingBreakdown([
    { rating: "5.0", count: 2 },
    { rating: "4.0", count: 1 },
  ]);
  assert.deepEqual(summarizeRatingBreakdown(b2), {
    reviewCount: 3,
    averageRating: 4.67,
  });
});