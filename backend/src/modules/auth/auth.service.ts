import { eq, or } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import { hashPassword, verifyPassword } from "../../lib/password";
import { isUniqueViolation } from "../../lib/db-errors";
import type { LoginInput, RegisterInput } from "./auth.validators";

// Kolom yang boleh keluar ke client. passwordHash TIDAK ada.
const publicColumns = {
  id: users.id,
  username: users.username,
  email: users.email,
  displayName: users.displayName,
  bio: users.bio,
  avatarUrl: users.avatarUrl,
  role: users.role,
  status: users.status,
  profileVisibility: users.profileVisibility,
  collectionVisibility: users.collectionVisibility,
  createdAt: users.createdAt,
};

export async function register(input: RegisterInput) {
  const taken = await db
    .select({ email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, input.email), eq(users.username, input.username)));

  if (taken.some((t) => t.email === input.email)) {
    throw new AppError(409, "Email sudah terdaftar", "EMAIL_TAKEN");
  }
  if (taken.some((t) => t.username === input.username)) {
    throw new AppError(409, "Username sudah dipakai", "USERNAME_TAKEN");
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const [created] = await db
      .insert(users)
      .values({
        username: input.username,
        email: input.email,
        passwordHash,
        displayName: input.displayName ?? input.username,
      })
      .returning(publicColumns);
    return created;
  } catch (err) {
    // Dua request bersamaan lolos pre-check. Unique constraint di DB jadi pengaman terakhir.
    if (isUniqueViolation(err)) {
      throw new AppError(409, "Email atau username sudah dipakai", "DUPLICATE");
    }
    throw err;
  }
}

export async function login(input: LoginInput) {
  const [row] = await db
    .select({ ...publicColumns, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  const ok = await verifyPassword(input.password, row?.passwordHash);
  if (!row || !ok) {
    // Pesan sama untuk email salah dan password salah
    throw new AppError(401, "Email atau password salah", "INVALID_CREDENTIALS");
  }

  if (row.status === "suspended") {
    throw new AppError(403, "Akun kamu sedang ditangguhkan", "ACCOUNT_SUSPENDED");
  }
  if (row.status === "banned") {
    throw new AppError(403, "Akun kamu diblokir", "ACCOUNT_BANNED");
  }

  const { passwordHash: _omit, ...user } = row;
  return user;
}

export async function getPublicUserById(id: string) {
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}