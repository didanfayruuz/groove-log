import type { RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import { AUTH_COOKIE } from "../lib/cookie";
import { verifyToken } from "../lib/jwt";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "./error";
import type { AuthUser } from "../types/express";

async function resolveUser(token: string | undefined): Promise<AuthUser | null> {
  if (!token) return null;

  let userId: string;
  try {
    userId = verifyToken(token).sub;
  } catch {
    return null;
  }

  // Role dan status selalu dibaca dari DB, bukan dari token.
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}

// Untuk halaman publik. Login opsional. Token rusak atau akun nonaktif diperlakukan sebagai tamu.
export const optionalAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req.cookies?.[AUTH_COOKIE]);
  if (user && user.status === "active") req.user = user;
  next();
});

// Wajib login.
export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req.cookies?.[AUTH_COOKIE]);
  if (!user) throw new AppError(401, "Silakan login terlebih dahulu", "UNAUTHENTICATED");
  if (user.status !== "active") {
    throw new AppError(403, "Akun tidak aktif", "ACCOUNT_INACTIVE");
  }
  req.user = user;
  next();
});

// Pasang SETELAH requireAuth.
export const requireRole =
  (...roles: AuthUser["role"][]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new AppError(401, "Silakan login terlebih dahulu", "UNAUTHENTICATED"));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "Kamu tidak punya akses", "FORBIDDEN"));
    }
    next();
  };