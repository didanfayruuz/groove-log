import { pgTable, uuid, varchar, text, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { users } from "./users";

export const moderationLogs = pgTable(
  "moderation_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    targetType: varchar("target_type", { length: 50 }).notNull(),
    targetId: uuid("target_id").notNull(),
    action: varchar("action", { length: 50 }).notNull(),
    reason: text("reason").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("moderation_logs_target_idx").on(t.targetType, t.targetId, t.createdAt),
    index("moderation_logs_admin_idx").on(t.adminId, t.createdAt),
    index("moderation_logs_created_at_idx").on(t.createdAt),
    index("moderation_logs_action_idx").on(t.action),
  ]
);

export const externalApiCache = pgTable(
  "external_api_cache",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: varchar("key", { length: 512 }).notNull().unique(),
    payload: jsonb("payload").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("external_api_cache_expires_idx").on(t.expiresAt)]
);