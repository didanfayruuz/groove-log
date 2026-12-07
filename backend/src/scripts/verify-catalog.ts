/* Verifikasi katalog end-to-end terhadap MusicBrainz/TheAudioDB ASLI + DB lokal.
 * Jalankan: npm run verify:catalog  (butuh internet & Postgres lokal; menulis ke DB dev) */
import "dotenv/config";
import { like, sql } from "drizzle-orm";
import { db } from "../db";
import { albums, externalApiCache } from "../db/schema";
import { listAlbums } from "../modules/albums/albums.service";
import { listQuerySchema } from "../modules/albums/albums.validators";
import { albumByReleaseGroupMbid } from "../modules/albums/theaudiodb.client";

type Row = Awaited<ReturnType<typeof listAlbums>>["items"][number];
let failures = 0;
const check = (ok: boolean, label: string) => {
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures++;
};
const query = (o: Record<string, unknown>) => listQuerySchema.parse(o);

// Pemanggilan LIVE ke MusicBrainz bisa kena throttle sesaat (503) dari IP ini. Tunggu lalu ulangi,
// supaya uji akurasi tidak tercampur dengan gangguan jaringan. Kasus kegagalan diuji terpisah di bawah.
async function live(o: Record<string, unknown>, tries = 5) {
  let res = await listAlbums(query(o));
  for (let i = 1; i < tries && (res.meta.status === "RATE_LIMITED" || res.meta.status === "PROVIDER_UNAVAILABLE"); i++) {
    console.log(`  (MB throttle sesaat, tunggu 10 dtk lalu ulangi ${i}/${tries - 1})`);
    await new Promise((r) => setTimeout(r, 10_000));
    res = await listAlbums(query(o));
  }
  return res;
}
const fmt = (r: Row) =>
  `${String(r.releaseYear ?? "????")}  ${r.title}  [${r.primaryType ?? "?"}${r.secondaryTypes?.length ? "/" + r.secondaryTypes.join(",") : ""}]  — ${r.artists.map((a) => a.name).join(", ")}`;

async function artistRun(name: string, expected: { title: string; year: number; type: string }[] = []) {
  console.log(`\n=== ${name} ===`);
  const t0 = Date.now();
  const res = await live({ q: name, limit: 48 });
  console.log(`  status=${res.meta.status} mb=${res.meta.providers.musicbrainz} tadb=${res.meta.providers.theaudiodb} total=${res.meta.total} (${Date.now() - t0} ms)`);
  console.log(`  artis terpilih: ${res.meta.artist?.name ?? "-"} (${res.meta.artist?.mbid ?? "-"})  kandidat=${res.meta.artistCandidates.length}`);
  res.items.slice(0, 20).forEach((r) => console.log("   ", fmt(r)));
  if (res.items.length > 20) console.log(`    ... +${res.items.length - 20} lainnya`);

  check(res.meta.status === "SUCCESS" || res.meta.status === "PARTIAL", "status sukses");
  check(res.items.length === res.meta.total || res.meta.totalPages > 1, "jumlah UI = total hasil terfilter");
  check(res.items.every((r) => !r.secondaryTypes?.length), "tidak ada Compilation/Live/Demo/dll di tampilan default");
  check(res.items.every((r) => r.primaryType === "Album" || r.primaryType === "EP"), "hanya Album & EP");
  check(new Set(res.items.map((r) => r.mbid)).size === res.items.length, "tidak ada kartu duplikat (1 release group = 1 kartu)");
  check(res.items.every((r) => r.artists.length > 0), "semua hasil punya artist credit");
  for (const e of expected) {
    const hit = res.items.find((r) => r.title === e.title && r.releaseYear === e.year && r.primaryType === e.type);
    check(Boolean(hit), `memuat ${e.title} (${e.year}, ${e.type})`);
  }
  return res;
}

async function main() {
  // ---------- Alice in Chains (uji utama) ----------
  const aic = await artistRun("Alice in Chains", [
    { title: "Facelift", year: 1990, type: "Album" },
    { title: "Dirt", year: 1992, type: "Album" },
    { title: "Jar of Flies", year: 1994, type: "EP" },
    { title: "Alice in Chains", year: 1995, type: "Album" },
  ]);
  const first4 = aic.items.slice(0, 6).map((r) => r.title);
  check(["Facelift", "Dirt", "Jar of Flies"].every((t) => first4.includes(t)), "album inti ada di 6 teratas (urut kronologis)");

  const comps = await live({ q: "Alice in Chains", category: "compilations" });
  const liveCat = await live({ q: "Alice in Chains", category: "live" });
  console.log(`\n  kategori: compilations=${comps.meta.total}, live=${liveCat.meta.total}`);
  check(comps.meta.total > 0, "kategori Compilations tidak kosong");
  check(comps.items.every((r) => r.secondaryTypes?.includes("Compilation")), "kategori Compilations hanya berisi Compilation");
  check(liveCat.meta.total > 0, "kategori Live tidak kosong");
  check(liveCat.items.every((r) => r.secondaryTypes?.includes("Live")), "kategori Live hanya berisi Live");

  const eps = await live({ q: "Alice in Chains", category: "eps" });
  check(eps.items.some((r) => r.title === "Jar of Flies"), "kategori EPs memuat Jar of Flies");
  const onlyAlbums = await live({ q: "Alice in Chains", category: "albums" });
  check(!onlyAlbums.items.some((r) => r.title === "Jar of Flies"), "kategori Studio Albums tidak memuat Jar of Flies");

  // Halaman 2 tidak memanggil provider
  const p2 = await live({ q: "Alice in Chains", limit: 4, page: 2 });
  check(p2.meta.providers.musicbrainz === "cached" || p2.meta.providers.musicbrainz === "skipped", "halaman 2 hanya membaca cache");
  check(p2.items.length > 0 && p2.meta.page === 2, "paginasi berfungsi");

  // ---------- Regresi ----------
  await artistRun("Taylor Swift");
  await artistRun("Kendrick Lamar");
  await artistRun("Radiohead");

  // ---------- Kasus khusus ----------
  console.log("\n=== Alice in Chainz (typo) ===");
  const typo = await live({ q: "Alice in Chainz" });
  console.log(`  status=${typo.meta.status} artist=${typo.meta.artist?.name ?? "-"} saran=${typo.meta.suggestion?.name ?? "-"} total=${typo.meta.total}`);
  check(typo.meta.artist === null, "tidak memilih artis diam-diam");
  check(typo.meta.suggestion?.name === "Alice in Chains", "menawarkan saran 'Alice in Chains'");

  console.log("\n=== Nirvana (ambigu) ===");
  const nir = await live({ q: "Nirvana" });
  console.log(`  artis=${nir.meta.artist?.name} (${nir.meta.artist?.mbid})\n  kandidat=${nir.meta.artistCandidates.map((c) => `${c.name} (${c.disambiguation ?? "-"}, skor ${c.score})`).join(" | ")}`);
  check(nir.meta.artistCandidates.length > 1, "mengembalikan >1 kandidat artis bernama sama");
  check(nir.meta.artist?.mbid === "5b11f4ce-a62d-471e-81fc-a69a8278c7da", "artis teratas = Nirvana (grunge AS), skor tertinggi");

  // ---------- Kegagalan provider (fetch dipatahkan sementara) ----------
  console.log("\n=== Simulasi kegagalan ===");
  const realFetch = globalThis.fetch;
  const host = (i: unknown) => new URL(typeof i === "string" || i instanceof URL ? i : (i as Request).url).hostname;

  // 1) MB 503 + tidak ada data lokal/cache
  globalThis.fetch = (async (i: any, init?: any) =>
    host(i).endsWith("musicbrainz.org") ? new Response("{}", { status: 503 }) : realFetch(i, init)) as typeof fetch;
  const rl = await listAlbums(query({ q: "Zzyxq Nonexistent Band 91827" }));
  console.log(`  MB 503, tanpa data  -> ${rl.meta.status}: ${rl.meta.message}`);
  check(rl.meta.status === "RATE_LIMITED", "503 tanpa data => RATE_LIMITED (bukan 'tidak ditemukan')");

  // 2) MB timeout/koneksi putus + tidak ada data
  globalThis.fetch = (async (i: any, init?: any) => {
    if (host(i).endsWith("musicbrainz.org")) throw new Error("ECONNRESET");
    return realFetch(i, init);
  }) as typeof fetch;
  const down = await listAlbums(query({ q: "Qwxzv Another Missing Act 5521" }));
  console.log(`  MB mati, tanpa data -> ${down.meta.status}: ${down.meta.message}`);
  check(down.meta.status === "PROVIDER_UNAVAILABLE", "MB mati tanpa data => PROVIDER_UNAVAILABLE");

  // 3) MB mati + cache KEDALUWARSA + data lokal ada => STALE_CACHE
  await db.update(externalApiCache).set({ expiresAt: new Date(Date.now() - 1000) }).where(like(externalApiCache.key, "mb:%"));
  const stale = await listAlbums(query({ q: "Alice in Chains" }));
  console.log(`  MB mati, ada lokal  -> ${stale.meta.status} (total=${stale.meta.total}): ${stale.meta.message}`);
  check(stale.meta.status === "STALE_CACHE" && stale.meta.total >= 9, "MB mati + data lokal => STALE_CACHE, album tetap tampil");
  check(stale.items.some((r) => r.title === "Dirt"), "data lokal tetap memuat Dirt");

  // 4) TheAudioDB mati, MB normal => PARTIAL (pulihkan cache MB dulu agar MB tidak dipanggil)
  await db.update(externalApiCache).set({ expiresAt: new Date(Date.now() + 3_600_000) }).where(like(externalApiCache.key, "mb:%"));
  globalThis.fetch = (async (i: any, init?: any) => {
    if (host(i).endsWith("theaudiodb.com")) throw new Error("ECONNRESET");
    return realFetch(i, init);
  }) as typeof fetch;
  await albumByReleaseGroupMbid("7d026b9c-9159-34b5-a40d-14f134718394").catch(() => undefined);
  const partial = await listAlbums(query({ q: "Alice in Chains" }));
  console.log(`  TADB mati, MB ok    -> ${partial.meta.status} mb=${partial.meta.providers.musicbrainz} tadb=${partial.meta.providers.theaudiodb}`);
  check(partial.meta.status === "PARTIAL" && partial.meta.total >= 9, "TheAudioDB mati => PARTIAL, album tetap tampil");

  globalThis.fetch = realFetch;

  // ---------- Artwork ----------
  console.log("\n=== Artwork (TheAudioDB di belakang layar, tunggu ~30 dtk) ===");
  await new Promise((r) => setTimeout(r, 30_000));
  const art = await db
    .select({ title: albums.title, cover: albums.coverUrl, fb: albums.fallbackCoverUrl, src: albums.artworkSource, meta: albums.metadataSource })
    .from(albums)
    .where(sql`${albums.title} in ('Facelift','Dirt','Jar of Flies') and ${albums.mbid} in ('7d026b9c-9159-34b5-a40d-14f134718394','92d8f0c4-8c64-3bee-bee1-812a70e77efa','3b6b7688-c97b-3d11-9334-3158468074f7')`);
  art.forEach((a) => console.log(`   ${a.title}: primary=${a.src} fallback=${a.fb ? "ada" : "tidak ada"} metadata=${a.meta}`));
  check(art.every((a) => a.cover), "semua album punya coverUrl utama (CAA)");
  check(art.some((a) => a.fb), "setidaknya sebagian album mendapat fallback TheAudioDB");

  console.log(`\n${failures === 0 ? "SEMUA PEMERIKSAAN LULUS" : `${failures} PEMERIKSAAN GAGAL`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
