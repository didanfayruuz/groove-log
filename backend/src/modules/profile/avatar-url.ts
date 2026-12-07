// Helper murni normalisasi & validasi keamanan `avatarUrl` teks.
// DILARANG melakukan HTTP fetch() ke URL target untuk mencegah celah SSRF dan menjaga latensi.

export const MAX_AVATAR_URL_LENGTH = 500;

// Karakter kontrol ASCII (0x00–0x1F termasuk \r, \n, \t) dan DEL (0x7F)
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

/**
 * Menormalisasi input avatarUrl:
 * - `null` -> `null`
 * - `""` atau hanya spasi (`"   "`) -> `null` (menghapus foto profil)
 * - Selain itu: hanya memangkas spasi biasa (`" "`) di awal & akhir agar karakter kontrol
 *   seperti `\n` atau `\r` tidak tersembunyi dan tetap tertangkap oleh `validateAvatarUrl`.
 */
export function normalizeAvatarUrl(input: string | null): string | null {
  if (input === null) return null;
  const trimmedSpaces = input.replace(/^ +| +$/g, "");
  if (trimmedSpaces === "") return null;
  return trimmedSpaces;
}

export type AvatarUrlValidationResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

/**
 * Memvalidasi string URL avatar secara ketat (setelah lolos normalizeAvatarUrl non-null).
 * Hanya mengizinkan protokol http: dan https:, hostname tidak kosong, tanpa kredensial,
 * tanpa karakter kontrol/spasi mentah, dan panjang <= 500 karakter.
 */
export function validateAvatarUrl(value: string): AvatarUrlValidationResult {
  if (CONTROL_CHAR_REGEX.test(value)) {
    return {
      ok: false,
      message: "URL avatar tidak boleh mengandung karakter kontrol atau baris baru",
    };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, message: "URL avatar tidak valid" };
  }

  if (/\s/.test(trimmed)) {
    return {
      ok: false,
      message: "URL avatar tidak boleh mengandung spasi (gunakan %20 bila perlu)",
    };
  }

  if (trimmed.length > MAX_AVATAR_URL_LENGTH) {
    return {
      ok: false,
      message: `URL avatar maksimal ${MAX_AVATAR_URL_LENGTH} karakter`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      message: "Format URL avatar tidak valid (gunakan URL lengkap http:// atau https://)",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      message: "URL avatar hanya boleh menggunakan protokol http:// atau https://",
    };
  }

  if (!parsed.hostname || parsed.hostname.startsWith(".") || parsed.hostname.endsWith(".")) {
    return {
      ok: false,
      message: "Hostname pada URL avatar tidak valid",
    };
  }

  if (parsed.username !== "" || parsed.password !== "") {
    return {
      ok: false,
      message: "URL avatar tidak boleh menyertakan kredensial (username atau password)",
    };
  }

  return { ok: true, url: trimmed };
}