import rateLimit from "express-rate-limit";
import { env } from "../config/env";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 20 : 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: { code: "RATE_LIMITED", message: "Terlalu banyak percobaan. Coba lagi nanti." },
  },
});

export const catalogLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.NODE_ENV === "production" ? 60 : 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: { code: "RATE_LIMITED", message: "Terlalu banyak request. Coba lagi sebentar." },
  },
});

export const reviewWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 30 : 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // per user. Pasang SETELAH requireAuth
  message: {
    error: { code: "RATE_LIMITED", message: "Terlalu banyak perubahan review. Coba lagi nanti." },
  },
});

export const libraryWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 120 : 2000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // pasang SETELAH requireAuth
  message: { error: { code: "RATE_LIMITED", message: "Terlalu banyak perubahan library. Coba lagi nanti." } },
});

export const profileWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 30 : 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // pasang SETELAH requireAuth
  message: { error: { code: "RATE_LIMITED", message: "Terlalu banyak perubahan profil. Coba lagi nanti." } },
});

export const avatarUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 10 : 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // pasang SETELAH requireAuth
  message: { error: { code: "RATE_LIMITED", message: "Terlalu banyak unggahan avatar. Coba lagi nanti." } },
});

export const adminWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 60 : 2000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // per staf. Pasang SETELAH requireAuth
  message: { error: { code: "RATE_LIMITED", message: "Terlalu banyak aksi admin. Coba lagi nanti." } },
});

export const communityWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 120 : 2000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // per user. Wajib dipasang SETELAH requireAuth
  message: {
    error: { code: "RATE_LIMITED", message: "Terlalu banyak aktivitas komunitas. Coba lagi nanti." },
  },
});

export const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 10 : 500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.id, // per user. Wajib dipasang SETELAH requireAuth
  message: {
    error: { code: "RATE_LIMITED", message: "Terlalu banyak pengiriman laporan. Coba lagi nanti." },
  },
});