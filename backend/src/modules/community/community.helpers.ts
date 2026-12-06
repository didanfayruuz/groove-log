import { z } from "zod";
import { AppError } from "../../middleware/error";

export const FEED_EVENT_KINDS = ["review", "collection"] as const;
export type FeedCursorKind = (typeof FEED_EVENT_KINDS)[number];

export interface FeedCursorPayload {
  /** ISO-8601 timestamp berpresisi milidetik */
  t: string;
  /** Jenis sumber event ('review' memiliki prioritas urut lebih tinggi dari 'collection' saat timestamp identik) */
  k: FeedCursorKind;
  /** UUID baris asli di tabel reviews atau collections */
  id: string;
}

const cursorPayloadSchema = z.object({
  t: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), "Timestamp cursor tidak valid"),
  k: z.enum(FEED_EVENT_KINDS),
  id: z.string().uuid("ID cursor bukan UUID valid"),
});

// 1. Encode & Decode Cursor Base64URL dengan validasi ketat
export function encodeFeedCursor(payload: FeedCursorPayload): string {
  const normalized: FeedCursorPayload = {
    t: new Date(payload.t).toISOString(),
    k: payload.k,
    id: payload.id,
  };
  return Buffer.from(JSON.stringify(normalized), "utf8").toString("base64url");
}

export function decodeFeedCursor(raw: string): FeedCursorPayload {
  const trimmed = raw.trim();
  if (!trimmed || !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    throw new AppError(422, "Cursor feed tidak valid", "VALIDATION_ERROR", [
      { field: "cursor", message: "Format cursor rusak" },
    ]);
  }

  let parsedJson: unknown;
  try {
    const jsonStr = Buffer.from(trimmed, "base64url").toString("utf8");
    parsedJson = JSON.parse(jsonStr);
  } catch {
    throw new AppError(422, "Cursor feed tidak valid", "VALIDATION_ERROR", [
      { field: "cursor", message: "Cursor tidak dapat dibaca" },
    ]);
  }

  const parsed = cursorPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new AppError(422, "Cursor feed tidak valid", "VALIDATION_ERROR", [
      { field: "cursor", message: parsed.error.issues[0]?.message ?? "Isi cursor tidak valid" },
    ]);
  }

  return {
    t: new Date(parsed.data.t).toISOString(),
    k: parsed.data.k,
    id: parsed.data.id,
  };
}

// 2. Komparator & Penggabung Dua Sumber Event Feed
// Urutan global deterministik: (activityAtMs DESC, kindRank DESC, rawId DESC)
export function kindRank(kind: FeedCursorKind): number {
  return kind === "review" ? 2 : 1;
}

export interface SortableFeedCandidate {
  kind: FeedCursorKind;
  rawId: string;
  activityAt: Date;
}

export function compareFeedEvents(a: SortableFeedCandidate, b: SortableFeedCandidate): number {
  // Potong ke milidetik agar identik 100% dengan date_trunc('milliseconds') di PostgreSQL & ISO string
  const aMs = Math.trunc(a.activityAt.getTime());
  const bMs = Math.trunc(b.activityAt.getTime());
  if (bMs !== aMs) return bMs - aMs;

  const rankDiff = kindRank(b.kind) - kindRank(a.kind);
  if (rankDiff !== 0) return rankDiff;

  return b.rawId.localeCompare(a.rawId);
}

export function mergeAndSliceFeed<T extends SortableFeedCandidate>(
  reviewEvents: readonly T[],
  collectionEvents: readonly T[],
  limit: number
): {
  items: T[];
  hasMore: boolean;
  nextCursor: string | null;
} {
  if (limit <= 0) {
    return { items: [], hasMore: false, nextCursor: null };
  }

  const merged = [...reviewEvents, ...collectionEvents].sort(compareFeedEvents);
  const hasMore = merged.length > limit;
  const items = merged.slice(0, limit);

  if (!hasMore || items.length === 0) {
    return { items, hasMore: false, nextCursor: null };
  }

  const last = items[items.length - 1];
  const nextCursor = encodeFeedCursor({
    t: last.activityAt.toISOString(),
    k: last.kind,
    id: last.rawId,
  });

  return { items, hasMore: true, nextCursor };
}

// 3. Perhitungan Skor Top Curators (bebas nilai negatif/NaN)
const safeCount = (n: number | null | undefined): number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;

export function computeCuratorScore(stats: {
  reviewCount: number;
  likesReceived: number;
  followerCount: number;
  collectionCount: number;
}): number {
  return (
    safeCount(stats.reviewCount) * 4 +
    safeCount(stats.followerCount) * 3 +
    safeCount(stats.likesReceived) * 2 +
    safeCount(stats.collectionCount) * 1
  );
}

// 4. Kebijakan Izin Melaporkan Review
export type ReportPolicyResult =
  | { ok: true }
  | { ok: false; status: number; code: string; message: string };

export function canSubmitReviewReport(args: {
  actorId: string;
  reviewAuthorId: string;
  reviewVisibility: "public" | "private";
  reviewModerationStatus: "published" | "hidden";
  authorStatus: "active" | "suspended" | "banned";
}): ReportPolicyResult {
  // Jangan bocorkan keberadaan review private, hidden, atau milik akun nonaktif
  if (
    args.reviewVisibility !== "public" ||
    args.reviewModerationStatus !== "published" ||
    args.authorStatus !== "active"
  ) {
    return {
      ok: false,
      status: 404,
      code: "REVIEW_NOT_FOUND",
      message: "Review tidak ditemukan",
    };
  }

  if (args.actorId === args.reviewAuthorId) {
    return {
      ok: false,
      status: 403,
      code: "CANNOT_REPORT_OWN_REVIEW",
      message: "Kamu tidak dapat melaporkan review milikmu sendiri",
    };
  }

  return { ok: true };
}