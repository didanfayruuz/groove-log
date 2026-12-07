import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../middleware/error";
import {
  canSubmitReviewReport,
  compareFeedEvents,
  computeCuratorScore,
  decodeFeedCursor,
  encodeFeedCursor,
  mergeAndSliceFeed,
  type SortableFeedCandidate,
} from "./community.helpers";

const UUID_1 = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";
const UUID_3 = "33333333-3333-4333-8333-333333333333";

test("encodeFeedCursor & decodeFeedCursor: round-trip valid dan menolak input rusak dengan 422", () => {
  const cursor = encodeFeedCursor({
    t: "2026-12-06T07:00:00.123Z",
    k: "review",
    id: UUID_1,
  });

  const decoded = decodeFeedCursor(cursor);
  assert.deepEqual(decoded, {
    t: "2026-12-06T07:00:00.123Z",
    k: "review",
    id: UUID_1,
  });

  const invalidCases = [
    "",
    "invalid!!!cursor",
    Buffer.from("bukan-json", "utf8").toString("base64url"),
    Buffer.from(JSON.stringify({ t: "bukan-tanggal", k: "review", id: UUID_1 })).toString("base64url"),
    Buffer.from(JSON.stringify({ t: "2026-12-06T07:00:00.000Z", k: "wishlist", id: UUID_1 })).toString("base64url"),
    Buffer.from(JSON.stringify({ t: "2026-12-06T07:00:00.000Z", k: "collection", id: "bukan-uuid" })).toString("base64url"),
  ];

  for (const bad of invalidCases) {
    assert.throws(
      () => decodeFeedCursor(bad),
      (err: unknown) => err instanceof AppError && err.status === 422 && err.code === "VALIDATION_ERROR"
    );
  }
});

test("compareFeedEvents & mergeAndSliceFeed: deterministik saat timestamp sama dan menghitung nextCursor akurat", () => {
  const sameTime = new Date("2026-12-06T08:00:00.000Z");
  const olderTime = new Date("2026-12-06T07:00:00.000Z");

  // Kedua sumber kosong
  assert.deepEqual(mergeAndSliceFeed([], [], 10), {
    items: [],
    hasMore: false,
    nextCursor: null,
  });

  const revA: SortableFeedCandidate = { kind: "review", rawId: UUID_1, activityAt: sameTime };
  const colA: SortableFeedCandidate = { kind: "collection", rawId: UUID_3, activityAt: sameTime };
  const revOld: SortableFeedCandidate = { kind: "review", rawId: UUID_2, activityAt: olderTime };

  // Pada timestamp identik, review (rank 2) selalu di atas collection (rank 1)
  assert.ok(compareFeedEvents(revA, colA) < 0);

  // Tepat sama dengan limit (3 item, limit 3) => hasMore: false, nextCursor: null
  const exact = mergeAndSliceFeed([revA, revOld], [colA], 3);
  assert.equal(exact.hasMore, false);
  assert.equal(exact.nextCursor, null);
  assert.deepEqual(
    exact.items.map((i) => `${i.kind}:${i.rawId}`),
    [`review:${UUID_1}`, `collection:${UUID_3}`, `review:${UUID_2}`]
  );

  // Lebih dari limit (3 item, limit 2) => hasMore: true, nextCursor menunjuk item ke-2 (colA)
  const paged = mergeAndSliceFeed([revA, revOld], [colA], 2);
  assert.equal(paged.hasMore, true);
  assert.ok(paged.nextCursor);
  assert.deepEqual(decodeFeedCursor(paged.nextCursor!), {
    t: sameTime.toISOString(),
    k: "collection",
    id: UUID_3,
  });
});

test("computeCuratorScore: bobot review*4 + follower*3 + like*2 + collection*1", () => {
  assert.equal(
    computeCuratorScore({
      reviewCount: 5,
      followerCount: 4,
      likesReceived: 10,
      collectionCount: 7,
    }),
    5 * 4 + 4 * 3 + 10 * 2 + 7 * 1
  );
  assert.equal(
    computeCuratorScore({
      reviewCount: -2,
      followerCount: 0,
      likesReceived: 0,
      collectionCount: 0,
    }),
    0
  );
});

test("canSubmitReviewReport: menolak milik sendiri (403) dan review private/hidden/author nonaktif (404)", () => {
  const own = canSubmitReviewReport({
    actorId: "u-1",
    reviewAuthorId: "u-1",
    reviewVisibility: "public",
    reviewModerationStatus: "published",
    authorStatus: "active",
  });
  assert.equal(own.ok, false);
  if (!own.ok) {
    assert.equal(own.status, 403);
    assert.equal(own.code, "CANNOT_REPORT_OWN_REVIEW");
  }

  for (const hiddenCase of [
    { reviewVisibility: "private" as const, reviewModerationStatus: "published" as const, authorStatus: "active" as const },
    { reviewVisibility: "public" as const, reviewModerationStatus: "hidden" as const, authorStatus: "active" as const },
    { reviewVisibility: "public" as const, reviewModerationStatus: "published" as const, authorStatus: "suspended" as const },
  ]) {
    const res = canSubmitReviewReport({
      actorId: "u-1",
      reviewAuthorId: "u-2",
      ...hiddenCase,
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.status, 404);
  }

  assert.deepEqual(
    canSubmitReviewReport({
      actorId: "u-1",
      reviewAuthorId: "u-2",
      reviewVisibility: "public",
      reviewModerationStatus: "published",
      authorStatus: "active",
    }),
    { ok: true }
  );
});