import { z } from "zod";
import {
  MODERATION_ACTIONS,
  REPORT_REASON_CATEGORIES,
  TARGET_TYPES,
  USER_ROLES,
  USER_STATUSES,
} from "./admin.constants";
import { parseLogDateRange } from "./admin.policy";

export const uuidParamSchema = z.string().uuid("ID tidak valid");

export const reasonSchema = z
  .string()
  .trim()
  .min(3, "Alasan (reason) minimal 3 karakter")
  .max(500, "Alasan (reason) maksimal 500 karakter");

const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
};

// ---------- Users ----------
export const adminUsersQuerySchema = z.object({
  ...pageFields,
  q: z.string().trim().max(100).optional(),
  status: z.enum(USER_STATUSES).optional(),
  role: z.enum(USER_ROLES).optional(),
  sort: z.enum(["newest", "oldest", "username"]).default("newest"),
});

export const changeUserStatusSchema = z.object({
  status: z.enum(USER_STATUSES),
  reason: reasonSchema,
});

export const changeUserRoleSchema = z.object({
  role: z.enum(USER_ROLES),
  reason: reasonSchema,
});

// ---------- Reviews ----------
export const adminReviewsQuerySchema = z.object({
  ...pageFields,
  q: z.string().trim().max(100).optional(),
  status: z.enum(["published", "hidden"]).optional(),
  userId: z.string().uuid("userId tidak valid").optional(),
  albumId: z.string().uuid("albumId tidak valid").optional(),
  sort: z.enum(["newest", "oldest", "highest", "lowest"]).default("newest"),
});

export const moderateReviewSchema = z.object({
  reason: reasonSchema,
});

// ---------- Reports ----------
export const adminReportsQuerySchema = z.object({
  ...pageFields,
  status: z.enum(["open", "resolved", "dismissed", "all"]).default("open"),
  reasonCategory: z.enum(REPORT_REASON_CATEGORIES).optional(),
  reviewId: z.string().uuid("reviewId tidak valid").optional(),
});

export const resolveAdminReportSchema = z.object({
  action: z.enum(["hide_review", "dismiss"]),
  note: z
    .string()
    .trim()
    .min(3, "Catatan resolusi (note) minimal 3 karakter")
    .max(500, "Catatan resolusi (note) maksimal 500 karakter"),
});

// ---------- Catalog ----------
const partialDateRegex = /^\d{4}(-\d{2}(-\d{2})?)?$/;

const partialDateField = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : s))
  .refine(
    (s) => s === null || partialDateRegex.test(s),
    "Tanggal harus berformat YYYY, YYYY-MM, atau YYYY-MM-DD"
  )
  .nullable()
  .optional();

const httpUrlField = z
  .string()
  .trim()
  .max(2000)
  .transform((s) => (s === "" ? null : s))
  .refine((s) => {
    if (s === null) return true;
    try {
      const u = new URL(s);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL cover harus diawali http:// atau https://")
  .nullable()
  .optional();

const nullableTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .transform((s) => (s === "" ? null : s))
    .nullable()
    .optional();

const uniqueUuidArray = z
  .array(z.string().uuid("ID relasi tidak valid"))
  .max(30)
  .transform((arr) => [...new Set(arr)]);

const newNamesArray = (maxLen: number) =>
  z
    .array(z.string().trim().min(1).max(maxLen))
    .max(20)
    .transform((arr) => [...new Set(arr)]);

export const adminAlbumsQuerySchema = z.object({
  ...pageFields,
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().toLowerCase().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  primaryType: z.string().trim().max(30).optional(),
  sort: z.enum(["newest", "oldest", "title", "created"]).default("created"),
});

export const adminOptionSearchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const createAdminAlbumSchema = z
  .object({
    title: z.string().trim().min(1, "Judul wajib diisi").max(255),
    mbid: z
      .string()
      .trim()
      .transform((s) => (s === "" ? null : s))
      .refine((s) => s === null || z.string().uuid().safeParse(s).success, "MBID harus UUID valid")
      .nullable()
      .optional(),
    primaryType: nullableTrimmed(30, "Primary type"),
    firstReleaseDate: partialDateField,
    releaseYear: z.number().int().min(1900).max(2100).nullable().optional(),
    coverUrl: httpUrlField,
    description: nullableTrimmed(5000, "Deskripsi"),
    artistIds: uniqueUuidArray.default([]),
    newArtists: newNamesArray(255).default([]),
    genreIds: uniqueUuidArray.default([]),
    newGenres: newNamesArray(80)
      .transform((arr) => [...new Set(arr.map((g) => g.toLowerCase()))])
      .default([]),
    reason: reasonSchema.optional(),
  })
  .refine(
    (v) => v.artistIds.length + v.newArtists.length >= 1,
    "Album wajib memiliki minimal 1 artis (artistIds atau newArtists)"
  );

export const updateAdminAlbumSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(255).optional(),
  mbid: z
    .string()
    .trim()
    .transform((s) => (s === "" ? null : s))
    .refine((s) => s === null || z.string().uuid().safeParse(s).success, "MBID harus UUID valid")
    .nullable()
    .optional(),
  primaryType: nullableTrimmed(30, "Primary type"),
  firstReleaseDate: partialDateField,
  releaseYear: z.number().int().min(1900).max(2100).nullable().optional(),
  coverUrl: httpUrlField,
  description: nullableTrimmed(5000, "Deskripsi"),
  artistIds: uniqueUuidArray.optional(),
  newArtists: newNamesArray(255).optional(),
  genreIds: uniqueUuidArray.optional(),
  newGenres: newNamesArray(80)
    .transform((arr) => [...new Set(arr.map((g) => g.toLowerCase()))])
    .optional(),
  reason: reasonSchema,
});

export const deleteAdminAlbumSchema = z.object({
  reason: reasonSchema,
});

// ---------- Logs ----------
export const adminLogsQuerySchema = z
  .object({
    ...pageFields,
    actorId: z.string().uuid("actorId tidak valid").optional(),
    targetType: z.enum(TARGET_TYPES).optional(),
    targetId: z.string().uuid("targetId tidak valid").optional(),
    action: z.enum(MODERATION_ACTIONS).optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
  })
  .superRefine((val, ctx) => {
    const res = parseLogDateRange(val.from, val.to);
    if (!res.ok) {
      ctx.addIssue({ code: "custom", path: ["from"], message: res.message });
    }
  });

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export type ChangeUserStatusInput = z.infer<typeof changeUserStatusSchema>;
export type ChangeUserRoleInput = z.infer<typeof changeUserRoleSchema>;
export type AdminReviewsQuery = z.infer<typeof adminReviewsQuerySchema>;
export type AdminReportsQuery = z.infer<typeof adminReportsQuerySchema>;
export type ResolveAdminReportInput = z.infer<typeof resolveAdminReportSchema>;
export type AdminAlbumsQuery = z.infer<typeof adminAlbumsQuerySchema>;
export type AdminOptionSearchQuery = z.infer<typeof adminOptionSearchSchema>;
export type CreateAdminAlbumInput = z.infer<typeof createAdminAlbumSchema>;
export type UpdateAdminAlbumInput = z.infer<typeof updateAdminAlbumSchema>;
export type DeleteAdminAlbumInput = z.infer<typeof deleteAdminAlbumSchema>;
export type AdminLogsQuery = z.infer<typeof adminLogsQuerySchema>;