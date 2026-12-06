export const MODERATION_ACTIONS = [
  "user.status_change",
  "user.role_change",
  "review.hide",
  "review.restore",
  "catalog.create",
  "catalog.update",
] as const;

export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const TARGET_TYPES = ["user", "review", "album"] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const USER_ROLES = ["member", "moderator", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "suspended", "banned"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];