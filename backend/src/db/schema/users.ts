import { sql } from "drizzle-orm";
import { pgTable, pgEnum, uuid, varchar, text, timestamp, check, index } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["member", "moderator", "admin"]);
export const userStatus = pgEnum("user_status", ["active", "suspended", "banned"]);
export const visibility = pgEnum("visibility", ["public", "private"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: varchar("username", { length: 30 }).notNull().unique(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    displayName: varchar("display_name", { length: 60 }),
    bio: text("bio"),
    location: varchar("location", { length: 100 }),
    avatarUrl: text("avatar_url"),
    role: userRole("role").notNull().default("member"),
    status: userStatus("status").notNull().default("active"),
    profileVisibility: visibility("profile_visibility").notNull().default("public"),
    collectionVisibility: visibility("collection_visibility").notNull().default("public"),
    // null = belum pernah ganti username (boleh langsung ganti sekali)
    usernameChangedAt: timestamp("username_changed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("users_bio_len_chk", sql`${t.bio} IS NULL OR char_length(${t.bio}) <= 200`),
    index("users_role_idx").on(t.role),
    index("users_status_idx").on(t.status),
    index("users_created_at_idx").on(t.createdAt),
  ]
);