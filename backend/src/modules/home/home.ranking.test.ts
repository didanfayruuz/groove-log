import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeActivityScore,
  computeBayesianScore,
  mapHomeReviewRow,
  mergeIdsWithFallback,
  selectFeaturedAlbumIds,
  type FeaturedCandidate,
} from "./home.ranking";

test("computeActivityScore: bobot review*3 + collection*2 + wishlist*1 dan aman nilai negatif", () => {
  assert.equal(
    computeActivityScore({ recentReviews: 2, recentCollections: 3, recentWishlists: 4 }),
    2 * 3 + 3 * 2 + 4 * 1
  );
  assert.equal(
    computeActivityScore({ recentReviews: -5, recentCollections: 0, recentWishlists: 0 }),
    0
  );
});

test("computeBayesianScore: 10 review 4.8 mengalahkan 1 review 5.0, dan aman saat 0 review", () => {
  assert.equal(computeBayesianScore({ averageRating: 5.0, reviewCount: 0, globalMean: 4.0 }), 0);
  assert.equal(computeBayesianScore({ averageRating: null, reviewCount: 5, globalMean: 4.0 }), 0);

  const oneFiveStar = computeBayesianScore({
    averageRating: 5.0,
    reviewCount: 1,
    globalMean: 4.0,
    minVotes: 3,
  });
  const tenHigh = computeBayesianScore({
    averageRating: 4.8,
    reviewCount: 10,
    globalMean: 4.0,
    minVotes: 3,
  });

  // (1/4)*5 + (3/4)*4 = 4.25 vs (10/13)*4.8 + (3/13)*4.0 = 4.615385
  assert.ok(Math.abs(oneFiveStar - 4.25) < 1e-5);
  assert.ok(tenHigh > oneFiveStar);

  // Fallback globalMean default saat DB belum punya rata-rata global
  const withDefaultMean = computeBayesianScore({
    averageRating: 4.5,
    reviewCount: 2,
    globalMean: null,
  });
  assert.ok(withDefaultMean > 3.5 && withDefaultMean < 4.5);
});

test("mergeIdsWithFallback: tanpa duplikat, menghormati limit, dan flag usedFallback akurat", () => {
  const full = mergeIdsWithFallback(["a", "b", "a", "c"], [["d", "e"]], 3);
  assert.deepEqual(full, { ids: ["a", "b", "c"], usedFallback: false });

  const withFb = mergeIdsWithFallback(["a"], [["a", "b"], ["b", "c", "d"]], 3);
  assert.deepEqual(withFb, { ids: ["a", "b", "c"], usedFallback: true });

  const emptyDb = mergeIdsWithFallback([], [[], []], 8);
  assert.deepEqual(emptyDb, { ids: [], usedFallback: false });
});

test("selectFeaturedAlbumIds: hindari excludeIds bila cukup, dan isi ulang bila album sedikit", () => {
  const make = (id: string, hasCover = true, rating = 4.5): FeaturedCandidate => ({
    id,
    hasCover,
    hasDescription: true,
    isCoreAlbumOrEp: true,
    averageRating: rating,
    reviewCount: 3,
    createdAtMs: 1_000,
  });

  const candidates = [make("hit-1", true, 5.0), make("feat-1", true, 4.7), make("feat-2", true, 4.6)];

  // Ketika kandidat di luar todaysHits cukup (butuh 2), hit-1 tidak ikut masuk
  const resEnough = selectFeaturedAlbumIds(candidates, ["hit-1"], 2);
  assert.deepEqual(resEnough, { ids: ["feat-1", "feat-2"], usedFallback: false });

  // Ketika total album di DB cuma 3 tetapi diminta limit 3, hit-1 diizinkan mengisi slot terakhir
  const resSmallDb = selectFeaturedAlbumIds(candidates, ["hit-1"], 3);
  assert.deepEqual(resSmallDb, { ids: ["feat-1", "feat-2", "hit-1"], usedFallback: true });
});

test("mapHomeReviewRow: konversi rating ke number, bersihkan author, & aman bila album hilang", () => {
  const map = new Map([
    [
      "al-1",
      {
        id: "al-1",
        title: "Dirt",
        coverUrl: "https://example.com/dirt.jpg",
        releaseYear: 1992,
        artists: [{ id: "ar-1", name: "Alice in Chains" }],
      },
    ],
  ]);

  const authorWithExtra = {
    id: "u-1",
    username: "rina",
    displayName: "Rina",
    avatarUrl: null,
    email: "secret@example.com",
    role: "member",
  } as unknown as {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };

  const mapped = mapHomeReviewRow(
    {
      id: "rev-1",
      albumId: "al-1",
      rating: "4.5",
      body: "Album grunge terbaik.",
      createdAt: new Date("2026-12-06T00:00:00.000Z"),
      updatedAt: new Date("2026-12-06T00:00:00.000Z"),
      author: authorWithExtra,
    },
    map
  );

  assert.equal(typeof mapped.rating, "number");
  assert.equal(mapped.rating, 4.5);
  assert.equal("email" in mapped.author, false);
  assert.equal("role" in mapped.author, false);
  assert.equal(mapped.album?.title, "Dirt");

  const missingAlbum = mapHomeReviewRow(
    {
      id: "rev-2",
      albumId: "al-hilang",
      rating: "3.0",
      body: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      author: { id: "u-1", username: "rina", displayName: "Rina", avatarUrl: null },
    },
    map
  );
  assert.equal(missingAlbum.album, null);
});