import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { userAvatars, users } from "../../db/schema";
import { AppError } from "../../middleware/error";
import { sniffImage } from "./profile.logic";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png"]);

export function parseDeclaredMime(contentType: string | undefined): "image/jpeg" | "image/png" {
  const raw = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_MIMES.has(raw)) {
    throw new AppError(
      415,
      "Format avatar tidak didukung. Gunakan file JPG atau PNG",
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }
  return raw as "image/jpeg" | "image/png";
}

export async function saveAvatar(userId: string, contentType: string | undefined, body: unknown) {
  const declaredMime = parseDeclaredMime(contentType);

  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new AppError(400, "File avatar tidak boleh kosong", "EMPTY_FILE");
  }
  if (body.length > MAX_AVATAR_BYTES) {
    throw new AppError(
      413,
      "Ukuran file melebihi batas maksimal (2 MB)",
      "PAYLOAD_TOO_LARGE"
    );
  }

  const detectedMime = sniffImage(body);
  if (!detectedMime) {
    throw new AppError(
      415,
      "Isi file bukan gambar JPG atau PNG yang valid",
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }
  if (detectedMime !== declaredMime) {
    throw new AppError(
      415,
      "Header Content-Type tidak cocok dengan format gambar sebenarnya",
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }

  const sha256 = createHash("sha256").update(body).digest("hex");
  const avatarUrl = `/api/avatars/${userId}?v=${sha256.slice(0, 12)}`;
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .insert(userAvatars)
      .values({
        userId,
        mime: detectedMime,
        bytes: body,
        sizeBytes: body.length,
        sha256,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userAvatars.userId,
        set: {
          mime: detectedMime,
          bytes: body,
          sizeBytes: body.length,
          sha256,
          updatedAt: now,
        },
      });

    await tx
      .update(users)
      .set({ avatarUrl, updatedAt: now })
      .where(eq(users.id, userId));
  });

  return { avatarUrl };
}

export async function deleteAvatar(userId: string) {
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.delete(userAvatars).where(eq(userAvatars.userId, userId));
    await tx.update(users).set({ avatarUrl: null, updatedAt: now }).where(eq(users.id, userId));
  });
  return { avatarUrl: null };
}

export async function getAvatarByUserId(userId: string) {
  const [row] = await db
    .select({
      mime: userAvatars.mime,
      bytes: userAvatars.bytes,
      sizeBytes: userAvatars.sizeBytes,
      sha256: userAvatars.sha256,
    })
    .from(userAvatars)
    .where(eq(userAvatars.userId, userId))
    .limit(1);

  if (!row) throw new AppError(404, "Avatar tidak ditemukan", "AVATAR_NOT_FOUND");
  return row;
}