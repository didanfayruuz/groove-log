import "dotenv/config";
import { z } from "zod";
import {
  parseAllowedOrigins,
  parseTrustProxy,
  resolveCookieOptions,
} from "./deploy.helpers";

const emptyToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.string().url("DATABASE_URL harus berupa URL PostgreSQL yang valid"),
    DATABASE_URL_DIRECT: z.preprocess(
      emptyToUndefined,
      z.string().url("DATABASE_URL_DIRECT harus berupa URL PostgreSQL yang valid").optional()
    ),
    JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    TRUST_PROXY: z.preprocess(emptyToUndefined, z.string().optional()),
    COOKIE_SAME_SITE: z.preprocess(
      emptyToUndefined,
      z.enum(["lax", "none", "strict"]).optional()
    ),
    MB_USER_AGENT: z.string().trim().min(5, "MB_USER_AGENT wajib diisi (sertakan kontak tim)"),
    // Kunci publik "123" = kunci uji gratis TheAudioDB V1. Ganti jika punya kunci sendiri.
    TADB_API_KEY: z.string().min(1).default("123"),
  })
  .superRefine((val, ctx) => {
    const prod = val.NODE_ENV === "production";

    if (prod && val.JWT_SECRET.length < 32) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "JWT_SECRET wajib minimal 32 karakter saat NODE_ENV=production",
      });
    }

    try {
      parseAllowedOrigins(val.CORS_ORIGIN, prod);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["CORS_ORIGIN"],
        message: (err as Error).message,
      });
    }

    try {
      parseTrustProxy(val.TRUST_PROXY, prod);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["TRUST_PROXY"],
        message: (err as Error).message,
      });
    }

    try {
      resolveCookieOptions({ isProd: prod, sameSiteOverride: val.COOKIE_SAME_SITE });
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["COOKIE_SAME_SITE"],
        message: (err as Error).message,
      });
    }
  });

export const env = schema.parse(process.env);
export const isProd = env.NODE_ENV === "production";
export const allowedOrigins = parseAllowedOrigins(env.CORS_ORIGIN, isProd);
export const trustProxyHops = parseTrustProxy(env.TRUST_PROXY, isProd);