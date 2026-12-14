export const MODERATION_ACTIONS = [
  "user.status_change",
  "user.role_change",
  "review.hide",
  "review.restore",
  "catalog.create",
  "catalog.update",
  "catalog.delete",
  "report.resolve",
  "report.dismiss",
  "comment.hide",
] as const;

export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const TARGET_TYPES = ["user", "review", "album", "report", "comment"] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const USER_ROLES = ["member", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "suspended", "banned"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_REASON_CATEGORIES = [
  "spam",
  "harassment",
  "hate_speech",
  "spoiler",
  "inappropriate",
  "other",
] as const;
export type ReportReasonCategory = (typeof REPORT_REASON_CATEGORIES)[number];