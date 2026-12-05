import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  MB_USER_AGENT: z.string().min(5),
  // Kunci publik "123" = kunci uji gratis TheAudioDB V1. Ganti jika punya kunci sendiri.
  TADB_API_KEY: z.string().min(1).default("123"),
});

export const env = schema.parse(process.env);