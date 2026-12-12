import { z } from "zod";

const ratingSchema = z
  .number()
  .min(0.5, "Rating minimal 0.5")
  .max(5, "Rating maksimal 5")
  .refine((v) => Number.isInteger(v * 2), "Rating harus kelipatan 0.5");

// "" jadi null. null berarti kosongkan teks review.
const bodySchema = z
  .string()
  .trim()
  .max(2000, "Review maksimal 2.000 karakter")
  .transform((s) => (s === "" ? null : s));

const visibilitySchema = z.enum(["public", "private"]);

export const createReviewSchema = z.object({
  rating: ratingSchema,
  body: bodySchema.nullable().optional(),
  visibility: visibilitySchema.default("public"),
});

// Skema terpisah TANPA default. Kalau pakai createReviewSchema.partial(),
// visibility bisa ter-reset ke "public" diam-diam saat PATCH.
export const updateReviewSchema = z
  .object({
    rating: ratingSchema.optional(),
    body: bodySchema.nullable().optional(),
    visibility: visibilitySchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Tidak ada data yang diubah");

export const uuidSchema = z.string().uuid("ID tidak valid");

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9_]+$/, "Username tidak valid");

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(["newest", "highest", "lowest"]).default("newest"),
  rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const pageQuerySchema = listQuerySchema.pick({ page: true, limit: true });

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type ReviewListQuery = z.infer<typeof listQuerySchema>;
export type PageQuery = z.infer<typeof pageQuerySchema>;