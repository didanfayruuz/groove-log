import { z } from "zod";
import { CATEGORIES } from "./albums.logic";
import { FORMAT_FAMILIES, type FormatFamily } from "./enrichment/enrichment.logic";

const formatSet = new Set<string>(FORMAT_FAMILIES);

// Mendukung satu nilai (?format=vinyl) atau dipisah koma (?format=vinyl,cd). Nilai tak dikenal -> 422.
const formatFilterSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((val) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  )
  .refine(
    (arr) => arr.length > 0 && arr.every((v) => formatSet.has(v)),
    `Format harus salah satu dari: ${FORMAT_FAMILIES.join(", ")}`
  )
  .transform((arr) => arr as FormatFamily[]);

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().toLowerCase().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  format: formatFilterSchema.optional(),
  artist: z.string().uuid().optional(),
  category: z.enum(CATEGORIES).default("albums_eps"),
  sort: z.enum(["relevance", "newest", "oldest", "rating", "title"]).default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export const idParamSchema = z.string().uuid("ID album tidak valid");

export type ListQuery = z.infer<typeof listQuerySchema>;