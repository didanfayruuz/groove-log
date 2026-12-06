import { z } from "zod";

export const homeQuerySchema = z.object({
  albumLimit: z.coerce
    .number()
    .int("albumLimit harus bilangan bulat")
    .min(1, "albumLimit minimal 1")
    .max(20, "albumLimit maksimal 20")
    .default(8),
  reviewLimit: z.coerce
    .number()
    .int("reviewLimit harus bilangan bulat")
    .min(1, "reviewLimit minimal 1")
    .max(20, "reviewLimit maksimal 20")
    .default(6),
});

export type HomeQuery = z.infer<typeof homeQuerySchema>;