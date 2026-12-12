// Fungsi murni modul Profil: tanpa database dan tanpa jaringan, supaya mudah diuji.

// ---------- akses & visibilitas ----------
export type ViewerLike = { id: string; role: "member" | "admin" } | null | undefined;

export type OwnerAccessInfo = {
  id: string;
  status: "active" | "suspended" | "banned";
  profileVisibility: "public" | "private";
  collectionVisibility: "public" | "private";
};

export type ProfileAccess = {
  access: "full" | "restricted" | "hidden";
  canSeeCollection: boolean;
  canSeeWishlist: boolean;
  canSeeVisibilityFlags: boolean;
  isOwner: boolean;
  isStaff: boolean;
};

export function resolveProfileAccess(args: {
  viewer: ViewerLike;
  owner: OwnerAccessInfo;
}): ProfileAccess {
  const { viewer, owner } = args;
  const isOwner = Boolean(viewer) && viewer!.id === owner.id;
  const isStaff = Boolean(viewer) && viewer!.role === "admin";
  const privileged = isOwner || isStaff;

  // Akun suspended/banned: hanya staf yang boleh melihat. Selain itu seolah-olah tidak ada.
  if (owner.status !== "active" && !isStaff) {
    return {
      access: "hidden",
      canSeeCollection: false,
      canSeeWishlist: false,
      canSeeVisibilityFlags: false,
      isOwner,
      isStaff,
    };
  }

  // Profil privat: orang lain hanya melihat kerangka minimal.
  if (owner.profileVisibility === "private" && !privileged) {
    return {
      access: "restricted",
      canSeeCollection: false,
      canSeeWishlist: false,
      canSeeVisibilityFlags: false,
      isOwner,
      isStaff,
    };
  }

  return {
    access: "full",
    canSeeCollection: isOwner || owner.collectionVisibility === "public",
    // Wishlist TIDAK pernah publik. Staf pun tidak.
    canSeeWishlist: isOwner,
    canSeeVisibilityFlags: privileged,
    isOwner,
    isStaff,
  };
}

// ---------- Top Genres ----------
export type GenreRow = { albumId: string; genre: string };
export type TopGenre = { name: string; count: number; percent: number };

const MAX_GENRES_PER_ALBUM = 3;

// Tiap album (distinct) menyumbang maksimal 3 genre. Persen = count / total semua sumbangan.
// Urutan stabil: count turun, lalu nama naik. Persen bisa tidak berjumlah tepat 100
// (pembulatan, dan genre di luar `limit` tidak ikut ditampilkan).
export function buildTopGenres(rows: GenreRow[], limit = 4): TopGenre[] {
  if (limit <= 0) return [];

  const perAlbum = new Map<string, Set<string>>();
  for (const { albumId, genre } of rows) {
    const name = genre.trim();
    if (!name) continue;
    let set = perAlbum.get(albumId);
    if (!set) {
      set = new Set<string>();
      perAlbum.set(albumId, set);
    }
    set.add(name);
  }

  const counts = new Map<string, number>();
  let total = 0;
  for (const set of perAlbum.values()) {
    const names = [...set].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).slice(0, MAX_GENRES_PER_ALBUM);
    for (const name of names) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
      total++;
    }
  }
  if (total === 0) return [];

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count, percent: Math.round((count / total) * 100) }));
}

// ---------- username ----------
const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "mod",
  "support",
  "help",
  "api",
  "me",
  "root",
  "system",
  "groovelog",
  "staff",
  "login",
  "register",
  "explore",
  "catalog",
  "community",
  "library",
  "profile",
  "search",
  "settings",
  "null",
  "undefined",
]);

export const isReservedUsername = (name: string) => RESERVED_USERNAMES.has(name.trim().toLowerCase());

// Normalisasi keyword pencarian user: buang spasi pinggir & awalan '@'. Minimal 2 karakter.
export function normalizeUserSearchKeyword(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, "").trim();
  if (cleaned.length < 2) return null;
  return cleaned;
}

export function usernameCooldown(
  changedAt: Date | null | undefined,
  now: Date,
  days = 30
): { allowed: boolean; nextChangeAt: Date | null } {
  if (!changedAt) return { allowed: true, nextChangeAt: null };
  const next = new Date(changedAt.getTime() + days * 24 * 60 * 60 * 1000);
  if (now.getTime() >= next.getTime()) return { allowed: true, nextChangeAt: null };
  return { allowed: false, nextChangeAt: next };
}

// ---------- teks opsional (bio, location) ----------
// Panjang dihitung per code point, sama seperti char_length() di PostgreSQL.
export const codePointLength = (s: string) => [...s].length;

export type NormalizedText = { ok: true; value: string | null } | { ok: false; reason: "too_long" };

export function normalizeOptionalText(input: string | null | undefined, max: number): NormalizedText {
  if (input === null || input === undefined) return { ok: true, value: null };
  const trimmed = input.trim();
  if (trimmed === "") return { ok: true, value: null };
  if (codePointLength(trimmed) > max) return { ok: false, reason: "too_long" };
  return { ok: true, value: trimmed };
}

// ---------- avatar ----------
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Cek magic bytes, BUKAN percaya Content-Type dari klien.
export function sniffImage(buf: Uint8Array): "image/png" | "image/jpeg" | null {
  if (buf.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((b, i) => buf[i] === b)) {
    return "image/png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  return null;
}

// Pencocokan header If-None-Match (mendukung "*", daftar ETag, dan awalan W/).
export function etagMatches(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
}