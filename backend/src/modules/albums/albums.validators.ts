import { z } from "zod";

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().toLowerCase().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  sort: z.enum(["relevance", "newest", "oldest", "rating", "title"]).default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export const idParamSchema = z.string().uuid("ID album tidak valid");

export type ListQuery = z.infer<typeof listQuerySchema>;