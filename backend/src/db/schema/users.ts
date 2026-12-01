import { pgTable, pgEnum, uuid, varchar, text, timestamp } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["member", "moderator", "admin"]);
export const userStatus = pgEnum("user_status", ["active", "suspended", "banned"]);
export const visibility = pgEnum("visibility", ["public", "private"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 30 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 60 }),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  role: userRole("role").notNull().default("member"),
  status: userStatus("status").notNull().default("active"),
  profileVisibility: visibility("profile_visibility").notNull().default("public"),
  collectionVisibility: visibility("collection_visibility").notNull().default("public"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});