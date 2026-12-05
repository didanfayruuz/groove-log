import { z } from "zod";

const uuid = z.string().uuid("ID tidak valid");
const statusSchema = z.enum(["owned", "listened"]);
const noteSchema = z
  .string()
  .trim()
  .max(500, "Catatan maksimal 500 karakter")
  .transform((s) => (s === "" ? null : s));

export const idSchema = uuid;

export const addCollectionSchema = z.object({
  albumId: uuid,
  releaseId: uuid.nullable().optional(), // null atau kosong = album-level
  status: statusSchema,
  note: noteSchema.nullable().optional(),
});

export const updateCollectionSchema = z
  .object({
    status: statusSchema.optional(),
    releaseId: uuid.nullable().optional(),
    note: noteSchema.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Tidak ada data yang diubah");

export const addWishlistSchema = z.object({ albumId: uuid });

const pageFields = {
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
  sort: z.enum(["recent", "title"]).default("recent"),
};

export const collectionQuerySchema = z.object({
  ...pageFields,
  status: z.enum(["all", "owned", "listened"]).default("all"),
});
export const wishlistQuerySchema = z.object(pageFields);

export type AddCollectionInput = z.infer<typeof addCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type CollectionQuery = z.infer<typeof collectionQuerySchema>;
export type WishlistQuery = z.infer<typeof wishlistQuerySchema>;