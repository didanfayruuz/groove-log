import { z } from "zod";
import { normalizeAvatarUrl, validateAvatarUrl } from "./avatar-url";
import { normalizeOptionalText } from "./profile.logic";

// Teks opsional: trim, "" atau null menjadi null, dan dibatasi per code point (sama dengan CHECK di DB).
const optionalText = (max: number, label: string) =>
  z
    .string()
    .transform((raw, ctx) => {
      const r = normalizeOptionalText(raw, max);
      if (!r.ok) {
        ctx.addIssue({ code: "custom", message: `${label} maksimal ${max} karakter` });
        return z.NEVER;
      }
      return r.value;
    })
    .nullable()
    .optional();

// URL foto profil opsional:
// - tidak dikirim (undefined) -> tidak mengubah avatar_url di DB
// - null / "" / "   " -> null (hapus foto profil)
// - string URL -> wajib http:// atau https:// valid, tanpa kredensial/newline, maks 500 karakter
const avatarUrlField = z
  .string()
  .nullable()
  .transform((raw, ctx) => {
    const normalized = normalizeAvatarUrl(raw);
    if (normalized === null) return null;

    const check = validateAvatarUrl(normalized);
    if (!check.ok) {
      ctx.addIssue({ code: "custom", message: check.message });
      return z.NEVER;
    }
    return check.url;
  })
  .optional();

// Aturan sama dengan register (huruf kecil, angka, underscore, 3-30).
const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(/^[a-z0-9_]+$/, "Username hanya huruf, angka, dan underscore");

const visibilityField = z.enum(["public", "private"]);

// Field sensitif tak dikenal (mis. role, status, email) tetap otomatis dibuang oleh z.object.
export const updateProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Display name wajib diisi")
      .max(60, "Display name maksimal 60 karakter")
      .optional(),
    username: usernameField.optional(),
    bio: optionalText(200, "Bio"),
    location: optionalText(100, "Location"),
    avatarUrl: avatarUrlField,
    profileVisibility: visibilityField.optional(),
    collectionVisibility: visibilityField.optional(),
  })
  .refine(
    (v) => Object.values(v).some((val) => val !== undefined),
    "Tidak ada data yang diubah"
  );

export const searchUsersQuerySchema = z.object({
  q: z.string().max(100).optional().default(""),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;