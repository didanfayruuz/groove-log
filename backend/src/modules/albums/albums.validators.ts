import { z } from "zod";
import { CATEGORIES } from "./albums.logic";

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().toLowerCase().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  // MBID artis yang dipilih user dari daftar kandidat
  artist: z.string().uuid().optional(),
  category: z.enum(CATEGORIES).default("albums_eps"),
  sort: z.enum(["relevance", "newest", "oldest", "rating", "title"]).default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export const idParamSchema = z.string().uuid("ID album tidak valid");

export type ListQuery = z.infer<typeof listQuerySchema>;