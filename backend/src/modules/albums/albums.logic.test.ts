import assert from "node:assert/strict";
import { test } from "node:test";
import {
  albumTypeLabel,
  deriveStatus,
  legacyExternal,
  nameSimilarity,
  normName,
  resolveArtistCandidates,
  safeImageUrl,
  worstState,
} from "./albums.logic";

const aic = { id: "4bd95eea-b9f6-4d70-a36c-cfea77431553", name: "Alice in Chains", score: 100 };

test("normName: abaikan huruf besar, spasi, tanda baca, aksen", () => {
  assert.equal(normName("  Alice   in CHAINS "), "aliceinchains");
  assert.equal(normName("Beyoncé"), "beyonce");
  assert.equal(normName("AC/DC"), "acdc");
  assert.equal(normName("Florence & the Machine"), normName("Florence and the Machine"));
});

test("artis: cocok persis dipilih, tanpa kandidat bila tidak ambigu", () => {
  const r = resolveArtistCandidates("alice in chains", [aic, { id: "x", name: "Alice N' Chains", score: 70 }]);
  assert.equal(r.artist?.mbid, aic.id);
  assert.deepEqual(r.candidates, []);
  assert.equal(r.suggestion, null);
});

test("artis: nama sama ber-skor tinggi => kandidat dikembalikan (tidak memilih diam-diam)", () => {
  const r = resolveArtistCandidates("Nirvana", [
    { id: "a", name: "Nirvana", score: 100, disambiguation: "90s grunge band" },
    { id: "b", name: "Nirvana", score: 100, disambiguation: "60s UK band" },
  ]);
  assert.equal(r.artist?.mbid, "a");
  assert.equal(r.candidates.length, 2);
});

test("artis: cocok lewat alias", () => {
  const r = resolveArtistCandidates("AiC", [{ ...aic, aliases: [{ name: "AIC" }] }]);
  assert.equal(r.artist?.mbid, aic.id);
});

test("artis: typo => tidak memilih artis, hanya memberi saran bila skor kuat", () => {
  const strong = resolveArtistCandidates("Alice in Chainz", [{ ...aic, score: 92 }]);
  assert.equal(strong.artist, null);
  assert.equal(strong.suggestion?.name, "Alice in Chains");

  const weak = resolveArtistCandidates("zzzz qqq", [{ ...aic, score: 40 }]);
  assert.equal(weak.artist, null);
  assert.equal(weak.suggestion, null);
});

test("artis: hasil kosong aman", () => {
  const r = resolveArtistCandidates("anything", []);
  assert.deepEqual(r, { artist: null, candidates: [], suggestion: null });
});

test("nameSimilarity: typo kecil tinggi, nama berbeda rendah", () => {
  assert.ok(nameSimilarity("Alice in Chainz", "Alice in Chains") >= 0.9);
  assert.ok(nameSimilarity("Radiohed", "Radiohead") >= 0.8);
  assert.ok(nameSimilarity("Taylor Swift", "Kendrick Lamar") < 0.4);
  assert.equal(nameSimilarity("", "x"), 0);
});

test("artis: saran typo memakai kemiripan nama, bukan sekadar skor MB", () => {
  const noisy = resolveArtistCandidates("Alice in Chainz", [
    { id: "x", name: "Totally Different Band", score: 95 },
    { ...aic, score: 60 },
  ]);
  assert.equal(noisy.suggestion?.name, "Alice in Chains");
  const none = resolveArtistCandidates("Alice in Chainz", [{ id: "x", name: "Totally Different Band", score: 95 }]);
  assert.equal(none.suggestion, null);
});

const base = { invalidQuery: false, attempted: true, mb: "success", tadb: "background", total: 9, staleCache: false } as const;

test("status: sukses", () => {
  assert.equal(deriveStatus({ ...base }).status, "SUCCESS");
});
test("status: sukses tapi kosong BUKAN gangguan provider", () => {
  assert.equal(deriveStatus({ ...base, total: 0 }).status, "SUCCESS_EMPTY");
});
test("status: MB gagal + ada data lokal => STALE_CACHE", () => {
  assert.equal(deriveStatus({ ...base, mb: "failed", total: 5 }).status, "STALE_CACHE");
});
test("status: MB gagal + cache kedaluwarsa dipakai => STALE_CACHE", () => {
  assert.equal(deriveStatus({ ...base, mb: "failed", total: 0, staleCache: true }).status, "STALE_CACHE");
});
test("status: MB gagal + tidak ada data => PROVIDER_UNAVAILABLE, bukan 'tidak ditemukan'", () => {
  assert.equal(deriveStatus({ ...base, mb: "failed", total: 0 }).status, "PROVIDER_UNAVAILABLE");
});
test("status: rate limit + tidak ada data => RATE_LIMITED", () => {
  assert.equal(deriveStatus({ ...base, mb: "rate_limited", total: 0 }).status, "RATE_LIMITED");
});
test("status: MB ok, TheAudioDB gagal => PARTIAL", () => {
  assert.equal(deriveStatus({ ...base, tadb: "failed" }).status, "PARTIAL");
});
test("status: query 1 karakter => INVALID_QUERY", () => {
  assert.equal(deriveStatus({ ...base, invalidQuery: true }).status, "INVALID_QUERY");
});
test("status: pesan gangguan tidak membocorkan detail teknis", () => {
  const m = deriveStatus({ ...base, mb: "failed", total: 0 }).message ?? "";
  assert.ok(!/503|stack|ECONN|fetch/i.test(m));
});

test("legacyExternal & worstState", () => {
  assert.equal(legacyExternal("failed", true), "unavailable");
  assert.equal(legacyExternal("success", true), "fresh");
  assert.equal(legacyExternal("cached", true), "cached");
  assert.equal(legacyExternal("skipped", false), "skipped");
  assert.equal(worstState("success", "rate_limited", "cached"), "rate_limited");
  assert.equal(worstState("cached", "skipped"), "cached");
});

test("label tipe: EP tetap EP; secondary type didahulukan", () => {
  assert.equal(albumTypeLabel("EP", []), "EP");
  assert.equal(albumTypeLabel("Album", ["Compilation"]), "Compilation");
  assert.equal(albumTypeLabel("Album", null), "Album");
  assert.equal(albumTypeLabel(null, null), null);
});

test("safeImageUrl: hanya https dari theaudiodb.com", () => {
  assert.ok(safeImageUrl("https://r2.theaudiodb.com/images/media/album/thumb/x.jpg"));
  assert.equal(safeImageUrl("http://r2.theaudiodb.com/x.jpg"), null);
  assert.equal(safeImageUrl("https://evil.example.com/x.jpg"), null);
  assert.equal(safeImageUrl("https://theaudiodb.com.evil.com/x.jpg"), null);
  assert.equal(safeImageUrl(""), null);
  assert.equal(safeImageUrl(null), null);
});
