import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_AVATAR_URL_LENGTH,
  normalizeAvatarUrl,
  validateAvatarUrl,
} from "./avatar-url";
import { updateProfileSchema } from "./profile.validators";

test("normalizeAvatarUrl: null, kosong, dan spasi menjadi null; URL di-trim spasinya", () => {
  assert.equal(normalizeAvatarUrl(null), null);
  assert.equal(normalizeAvatarUrl(""), null);
  assert.equal(normalizeAvatarUrl("     "), null);
  assert.equal(
    normalizeAvatarUrl("  https://example.com/a.jpg  "),
    "https://example.com/a.jpg"
  );
});

test("validateAvatarUrl: meloloskan URL http/https valid dengan atau tanpa ekstensi gambar", () => {
  const validUrls = [
    "https://example.com/pic.png",
    "http://example.com/img?size=200&v=1",
    "https://avatars.githubusercontent.com/u/12345?v=4",
    "https://lh3.googleusercontent.com/a/ACg8ocK_avatar_token=s96-c",
    `https://example.com/${"a".repeat(MAX_AVATAR_URL_LENGTH - 20)}`,
  ];

  for (const url of validUrls) {
    const res = validateAvatarUrl(url);
    assert.deepEqual(res, { ok: true, url }, `Harusnya valid: ${url}`);
  }
});

test("validateAvatarUrl: menolak skema berbahaya, path relatif, kredensial, newline, dan > 500 karakter", () => {
  const rejectedUrls = [
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA",
    "vbscript:msgbox(1)",
    "file:///C:/Users/test.png",
    "ftp://example.com/a.png",
    "blob:https://example.com/550e8400-e29b-41d4-a716-446655440000",
    "/relative/path.png",
    "bukan-url",
    "https://user:pass@example.com/a.png",
    "https://user@example.com/a.png",
    "https://example.com/avatar\n.png",
    "https://example.com/avatar\r.png",
    "https://example.com/avatar\t.png",
    "https://example.com/nama dengan spasi.png",
    `https://example.com/${"a".repeat(MAX_AVATAR_URL_LENGTH)}`,
  ];

  for (const bad of rejectedUrls) {
    const res = validateAvatarUrl(bad);
    assert.equal(res.ok, false, `Harusnya ditolak: ${bad}`);
  }
});

test("updateProfileSchema: mendukung 3 state avatarUrl (set, hapus via null/'', dan biarkan saat undefined)", () => {
  // 1. Set URL valid + trim spasi pinggir
  const s1 = updateProfileSchema.safeParse({
    avatarUrl: "  https://avatars.githubusercontent.com/u/1?v=4  ",
  });
  assert.equal(s1.success, true);
  if (s1.success) {
    assert.equal(s1.data.avatarUrl, "https://avatars.githubusercontent.com/u/1?v=4");
  }

  // 2. Hapus via null
  const s2 = updateProfileSchema.safeParse({ avatarUrl: null });
  assert.equal(s2.success, true);
  if (s2.success) {
    assert.equal(s2.data.avatarUrl, null);
  }

  // 3. Hapus via string kosong "" dan "   "
  const s3 = updateProfileSchema.safeParse({ avatarUrl: "" });
  assert.equal(s3.success, true);
  if (s3.success) assert.equal(s3.data.avatarUrl, null);

  const s4 = updateProfileSchema.safeParse({ avatarUrl: "   " });
  assert.equal(s4.success, true);
  if (s4.success) assert.equal(s4.data.avatarUrl, null);

  // 4. Partial PATCH tanpa avatarUrl -> avatarUrl tetap undefined (TIDAK berubah jadi null!)
  const s5 = updateProfileSchema.safeParse({ bio: "Halo dunia" });
  assert.equal(s5.success, true);
  if (s5.success) {
    assert.equal(s5.data.bio, "Halo dunia");
    assert.equal(s5.data.avatarUrl, undefined);
  }

  // 5. Skema XSS ditolak
  const s6 = updateProfileSchema.safeParse({ avatarUrl: "javascript:alert(1)" });
  assert.equal(s6.success, false);

  // 6. Objek kosong {} ditolak ("minimal satu field")
  const s7 = updateProfileSchema.safeParse({});
  assert.equal(s7.success, false);
});