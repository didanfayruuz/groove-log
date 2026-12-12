import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTopGenres,
  codePointLength,
  etagMatches,
  isReservedUsername,
  normalizeOptionalText,
  normalizeUserSearchKeyword,
  resolveProfileAccess,
  sniffImage,
  usernameCooldown,
  type OwnerAccessInfo,
  type ViewerLike,
} from "./profile.logic";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";

const viewers: Record<string, ViewerLike> = {
  anonim: undefined,
  memberLain: { id: OTHER_ID, role: "member" },
  pemilik: { id: OWNER_ID, role: "member" },
  admin: { id: "44444444-4444-4444-8444-444444444444", role: "admin" },
};
const profileVis = ["public", "private"] as const;
const collectionVis = ["public", "private"] as const;
const statuses = ["active", "suspended", "banned"] as const;

const owner = (
  profileVisibility: "public" | "private",
  collectionVisibility: "public" | "private",
  status: "active" | "suspended" | "banned"
): OwnerAccessInfo => ({ id: OWNER_ID, status, profileVisibility, collectionVisibility });

test("akses: profil publik + koleksi publik, status active", () => {
  const o = owner("public", "public", "active");
  assert.deepEqual(resolveProfileAccess({ viewer: undefined, owner: o }), {
    access: "full",
    canSeeCollection: true,
    canSeeWishlist: false,
    canSeeVisibilityFlags: false,
    isOwner: false,
    isStaff: false,
  });
  assert.deepEqual(resolveProfileAccess({ viewer: viewers.pemilik, owner: o }), {
    access: "full",
    canSeeCollection: true,
    canSeeWishlist: true,
    canSeeVisibilityFlags: true,
    isOwner: true,
    isStaff: false,
  });
});

test("akses: profil privat => orang lain restricted, pemilik & staf full", () => {
  const o = owner("private", "public", "active");
  assert.equal(resolveProfileAccess({ viewer: undefined, owner: o }).access, "restricted");
  assert.equal(resolveProfileAccess({ viewer: viewers.memberLain, owner: o }).access, "restricted");
  assert.equal(resolveProfileAccess({ viewer: viewers.pemilik, owner: o }).access, "full");
  assert.equal(resolveProfileAccess({ viewer: viewers.admin, owner: o }).access, "full");
});

test("akses: koleksi privat => bukan pemilik (termasuk staf) tidak bisa melihat koleksi", () => {
  const o = owner("public", "private", "active");
  assert.equal(resolveProfileAccess({ viewer: undefined, owner: o }).canSeeCollection, false);
  assert.equal(resolveProfileAccess({ viewer: viewers.memberLain, owner: o }).canSeeCollection, false);
  assert.equal(resolveProfileAccess({ viewer: viewers.pemilik, owner: o }).canSeeCollection, true);
  assert.equal(resolveProfileAccess({ viewer: viewers.admin, owner: o }).canSeeCollection, false);
});

test("akses: status suspended/banned => hidden untuk non-staf, staf tetap full", () => {
  for (const status of ["suspended", "banned"] as const) {
    const o = owner("public", "public", status);
    assert.equal(resolveProfileAccess({ viewer: undefined, owner: o }).access, "hidden");
    assert.equal(resolveProfileAccess({ viewer: viewers.memberLain, owner: o }).access, "hidden");
    assert.equal(resolveProfileAccess({ viewer: viewers.admin, owner: o }).access, "full");
  }
});

test("akses: matriks lengkap 4 viewer x 2 x 2 x 3 status = 48 kombinasi memenuhi invarian", () => {
  let n = 0;
  for (const [vName, viewer] of Object.entries(viewers)) {
    for (const pv of profileVis) {
      for (const cv of collectionVis) {
        for (const st of statuses) {
          n++;
          const r = resolveProfileAccess({ viewer, owner: owner(pv, cv, st) });
          const label = `${vName} pv=${pv} cv=${cv} status=${st}`;
          const isStaff = vName === "admin";
          const isOwner = vName === "pemilik";

          if (r.canSeeWishlist) assert.ok(isOwner && r.access === "full", `wishlist bocor: ${label}`);
          if (isStaff) assert.equal(r.canSeeWishlist, false, `staf tidak boleh wishlist: ${label}`);
          assert.equal(r.access === "hidden", st !== "active" && !isStaff, `hidden salah: ${label}`);
          assert.equal(
            r.access === "restricted",
            st === "active" && pv === "private" && !isOwner && !isStaff,
            `restricted salah: ${label}`
          );
          if (r.access !== "full") {
            assert.equal(r.canSeeCollection, false, `koleksi bocor: ${label}`);
            assert.equal(r.canSeeVisibilityFlags, false, `flag bocor: ${label}`);
          }
          if (r.canSeeCollection && cv === "private") {
            assert.ok(isOwner, `koleksi privat hanya untuk pemilik: ${label}`);
          }
          if (r.canSeeVisibilityFlags) assert.ok(isOwner || isStaff, `flag untuk non-privileged: ${label}`);
          if (isOwner && st === "active") {
            assert.equal(r.access, "full", label);
            assert.equal(r.canSeeCollection, true, label);
            assert.equal(r.canSeeWishlist, true, label);
          }
          assert.equal(r.isOwner, isOwner, label);
          assert.equal(r.isStaff, isStaff, label);
        }
      }
    }
  }
  assert.equal(n, 48);
});

test("topGenres: kosong => []", () => {
  assert.deepEqual(buildTopGenres([]), []);
});

test("topGenres: urut count desc lalu nama asc, maksimal 4, persen dari total sumbangan", () => {
  const rows = [
    { albumId: "a1", genre: "jazz" },
    { albumId: "a2", genre: "jazz" },
    { albumId: "a3", genre: "jazz" },
    { albumId: "a1", genre: "rock" },
    { albumId: "a2", genre: "rock" },
    { albumId: "a3", genre: "ambient" },
    { albumId: "a4", genre: "blues" },
    { albumId: "a5", genre: "folk" },
  ];
  assert.deepEqual(buildTopGenres(rows), [
    { name: "jazz", count: 3, percent: 38 },
    { name: "rock", count: 2, percent: 25 },
    { name: "ambient", count: 1, percent: 13 },
    { name: "blues", count: 1, percent: 13 },
  ]);
});

test("topGenres: album yang tercatat dua kali (baris duplikat) dihitung sekali", () => {
  const rows = [
    { albumId: "a1", genre: "jazz" },
    { albumId: "a1", genre: "jazz" },
    { albumId: "a2", genre: "jazz" },
  ];
  assert.deepEqual(buildTopGenres(rows), [{ name: "jazz", count: 2, percent: 100 }]);
});

test("topGenres: satu album maksimal 3 genre (deterministik, urut nama)", () => {
  const rows = ["delta", "alpha", "charlie", "bravo"].map((genre) => ({ albumId: "a1", genre }));
  assert.deepEqual(
    buildTopGenres(rows).map((g) => g.name),
    ["alpha", "bravo", "charlie"]
  );
});

test("topGenres: stabil terhadap urutan input, limit kustom, nama kosong diabaikan", () => {
  const a = [
    { albumId: "a1", genre: "x" },
    { albumId: "a2", genre: "y" },
    { albumId: "a3", genre: "  " },
  ];
  const b = [...a].reverse();
  assert.deepEqual(buildTopGenres(a), buildTopGenres(b));
  assert.equal(buildTopGenres(a, 1).length, 1);
  assert.deepEqual(buildTopGenres(a, 0), []);
});

test("isReservedUsername: daftar terlarang (tidak peka huruf besar)", () => {
  for (const n of ["admin", "Admin", "  STAFF ", "api", "me", "groovelog", "null", "undefined", "profile", "search"]) {
    assert.equal(isReservedUsername(n), true, n);
  }
  for (const n of ["rina", "budi", "admin2", "my_admin", "elenow"]) {
    assert.equal(isReservedUsername(n), false, n);
  }
});

test("normalizeUserSearchKeyword: minimal 2 karakter setelah trim dan strip '@'", () => {
  assert.equal(normalizeUserSearchKeyword(undefined), null);
  assert.equal(normalizeUserSearchKeyword(""), null);
  assert.equal(normalizeUserSearchKeyword("   "), null);
  assert.equal(normalizeUserSearchKeyword("a"), null);
  assert.equal(normalizeUserSearchKeyword("@a"), null);
  assert.equal(normalizeUserSearchKeyword("  @rina  "), "rina");
  assert.equal(normalizeUserSearchKeyword("Budi"), "Budi");
});

test("usernameCooldown: pertama kali boleh, 30 hari, batas tepat", () => {
  const now = new Date("2026-12-06T00:00:00.000Z");
  assert.deepEqual(usernameCooldown(null, now), { allowed: true, nextChangeAt: null });
  assert.deepEqual(usernameCooldown(undefined, now), { allowed: true, nextChangeAt: null });

  const recent = new Date("2026-12-01T00:00:00.000Z");
  const r = usernameCooldown(recent, now);
  assert.equal(r.allowed, false);
  assert.equal(r.nextChangeAt?.toISOString(), "2026-12-31T00:00:00.000Z");

  const exactly30 = new Date("2026-11-06T00:00:00.000Z");
  assert.equal(usernameCooldown(exactly30, now).allowed, true);
  const justUnder = new Date("2026-11-06T00:00:01.000Z");
  assert.equal(usernameCooldown(justUnder, now).allowed, false);
});

test("normalizeOptionalText: trim, kosong jadi null, batas per code point", () => {
  assert.deepEqual(normalizeOptionalText("  halo  ", 10), { ok: true, value: "halo" });
  assert.deepEqual(normalizeOptionalText("", 10), { ok: true, value: null });
  assert.deepEqual(normalizeOptionalText("   ", 10), { ok: true, value: null });
  assert.deepEqual(normalizeOptionalText(null, 10), { ok: true, value: null });
  assert.deepEqual(normalizeOptionalText(undefined, 10), { ok: true, value: null });
  assert.deepEqual(normalizeOptionalText("a".repeat(200), 200), { ok: true, value: "a".repeat(200) });
  assert.deepEqual(normalizeOptionalText("a".repeat(201), 200), { ok: false, reason: "too_long" });
  assert.equal(normalizeOptionalText("😀".repeat(200), 200).ok, true);
  assert.equal(normalizeOptionalText("😀".repeat(201), 200).ok, false);
  assert.equal(codePointLength("a😀b"), 3);
});

test("sniffImage: PNG, JPEG, dan format lain ditolak", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const gif = Buffer.from("GIF89a....", "ascii");
  const webp = Buffer.from("RIFF....WEBPVP8 ", "ascii");
  const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>", "utf8");
  const text = Buffer.from("ini bukan gambar", "utf8");

  assert.equal(sniffImage(png), "image/png");
  assert.equal(sniffImage(jpg), "image/jpeg");
  assert.equal(sniffImage(gif), null);
  assert.equal(sniffImage(webp), null);
  assert.equal(sniffImage(svg), null);
  assert.equal(sniffImage(text), null);
  assert.equal(sniffImage(Buffer.alloc(0)), null);
});

test("etagMatches: tepat, daftar, weak, wildcard, kosong", () => {
  const etag = '"abc123"';
  assert.equal(etagMatches('"abc123"', etag), true);
  assert.equal(etagMatches('W/"abc123"', etag), true);
  assert.equal(etagMatches('"zzz", "abc123"', etag), true);
  assert.equal(etagMatches("*", etag), true);
  assert.equal(etagMatches('"zzz"', etag), false);
  assert.equal(etagMatches(undefined, etag), false);
});