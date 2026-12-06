import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { moderationStatus, reviews } from "./reviews";
import { users } from "./users";

export const reportReasonCategory = pgEnum("report_reason_category", [
  "spam",
  "harassment",
  "hate_speech",
  "spoiler",
  "inappropriate",
  "other",
]);

export const reportStatus = pgEnum("report_status", ["open", "resolved", "dismissed"]);

// 1. Follows antar-pengguna
export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: uuid("following_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    check("follows_no_self_chk", sql`${t.followerId} <> ${t.followingId}`),
    index("follows_following_created_idx").on(t.followingId, t.createdAt),
    index("follows_follower_created_idx").on(t.followerId, t.createdAt),
  ]
);

// 2. Likes pada review publik
export const reviewLikes = pgTable(
  "review_likes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.reviewId] }),
    index("review_likes_review_created_idx").on(t.reviewId, t.createdAt),
  ]
);

// 3. Komentar 1 tingkat (flat comments) pada review publik
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: varchar("body", { length: 500 }).notNull(),
    moderationStatus: moderationStatus("moderation_status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("comments_review_created_idx").on(t.reviewId, t.createdAt, t.id),
    index("comments_user_created_idx").on(t.userId, t.createdAt),
  ]
);

// 4. Laporan review oleh member (terhubung ke antrean Admin)
export const reviewReports = pgTable(
  "review_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    // Nullable (onDelete: set null) agar riwayat laporan tetap utuh walau akun pelapor dihapus
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reasonCategory: reportReasonCategory("reason_category").notNull(),
    details: varchar("details", { length: 500 }),
    status: reportStatus("status").notNull().default("open"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionNote: varchar("resolution_note", { length: 500 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("review_reports_status_created_idx").on(t.status, t.createdAt),
    index("review_reports_review_status_idx").on(t.reviewId, t.status),
    // Satu pelapor hanya boleh punya maks 1 laporan berstatus 'open' untuk review yang sama
    uniqueIndex("review_reports_open_uq")
      .on(t.reviewId, t.reporterId)
      .where(sql`${t.status} = 'open'`),
  ]
);