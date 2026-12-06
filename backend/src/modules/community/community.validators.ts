import { z } from "zod";

export const REPORT_REASON_VALUES = [
  "spam",
  "harassment",
  "hate_speech",
  "spoiler",
  "inappropriate",
  "other",
] as const;

export type ReportReasonCategory = (typeof REPORT_REASON_VALUES)[number];

export const uuidParamSchema = z.string().uuid("ID tidak valid");

export const usernameParamSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username tidak valid")
  .max(30, "Username tidak valid")
  .regex(/^[a-z0-9_]+$/, "Username tidak valid");

export const offsetPageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Komentar tidak boleh kosong")
    .max(500, "Komentar maksimal 500 karakter"),
});

export const createReportSchema = z.object({
  reasonCategory: z.enum(REPORT_REASON_VALUES),
  details: z
    .string()
    .trim()
    .max(500, "Detail laporan maksimal 500 karakter")
    .transform((s) => (s === "" ? null : s))
    .nullable()
    .optional(),
});

export const communityFeedQuerySchema = z.object({
  tab: z.enum(["for_you", "following"]).default("for_you"),
  type: z.enum(["all", "review", "collection"]).default("all"),
  limit: z.coerce.number().int().min(1).max(30).default(15),
  cursor: z.string().trim().min(1).max(512).optional(),
});

export const topCuratorsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(6),
});

export type OffsetPageQuery = z.infer<typeof offsetPageQuerySchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type CommunityFeedQuery = z.infer<typeof communityFeedQuerySchema>;
export type TopCuratorsQuery = z.infer<typeof topCuratorsQuerySchema>;