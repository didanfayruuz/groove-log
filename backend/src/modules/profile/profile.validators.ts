import { z } from "zod";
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

// Aturan sama dengan register (huruf kecil, angka, underscore, 3-30).
const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(/^[a-z0-9_]+$/, "Username hanya huruf, angka, dan underscore");

const visibilityField = z.enum(["public", "private"]);

// Field tak dikenal (mis. avatarUrl, role, email) DIBUANG oleh Zod. avatarUrl hanya lewat endpoint avatar.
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
    profileVisibility: visibilityField.optional(),
    collectionVisibility: visibilityField.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Tidak ada data yang diubah");

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;