import { env } from "../../config/env";

// Adapter TheAudioDB V1 (provider SEKUNDER). Sengaja terisolasi: ganti kunci/versi di sini saja.
const BASE = `https://www.theaudiodb.com/api/v1/json/${env.TADB_API_KEY}`;
const MIN_GAP_MS = 2100; // kunci gratis ~30 request/menit
const TIMEOUT_MS = 8_000;
const MAX_PENDING = 20;
const FAILURE_MEMORY_MS = 10 * 60 * 1000;

export type TadbAlbum = {
  idAlbum?: string | null;
  idArtist?: string | null;
  strAlbum?: string | null;
  intYearReleased?: string | null;
  strMusicBrainzID?: string | null;
  strAlbumThumb?: string | null;
  strDescriptionEN?: string | null;
};
export type TadbDiscographyItem = { strAlbum?: string | null; intYearReleased?: string | null };

export class TheAudioDbError extends Error {
  constructor(public status: number | null, message: string) {
    super(message);
  }
}

// ---- ingatan kegagalan terakhir: dipakai untuk status PARTIAL ----
let lastFailureAt = 0;
export const tadbRecentlyFailed = () => Date.now() - lastFailureAt < FAILURE_MEMORY_MS;

// ---- antrean sederhana ----
let chain: Promise<unknown> = Promise.resolve();
let lastStart = 0;
let pending = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function schedule<T>(task: () => Promise<T>): Promise<T> {
  if (pending >= MAX_PENDING) {
    return Promise.reject(new TheAudioDbError(null, "Antrean TheAudioDB penuh"));
  }
  pending++;
  const result = chain.then(async () => {
    const wait = lastStart + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();
    return task();
  });
  const settled = result.finally(() => {
    pending--;
  });
  chain = settled.catch(() => undefined);
  return settled;
}

// V1 kadang membalas body kosong atau `null` saat tidak ada data. Itu BUKAN error.
async function tadbGet<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const url = new URL(`${BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  return schedule(async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
      if (!res.ok) throw new TheAudioDbError(res.status, `TheAudioDB ${res.status}`);
      const text = await res.text();
      if (!text.trim()) return null;
      try {
        return JSON.parse(text) as T | null;
      } catch {
        throw new TheAudioDbError(res.status, "TheAudioDB mengirim JSON tidak valid");
      }
    } catch (err) {
      lastFailureAt = Date.now();
      if (err instanceof TheAudioDbError) throw err;
      throw new TheAudioDbError(null, `TheAudioDB gagal: ${(err as Error).message}`);
    } finally {
      clearTimeout(timer);
    }
  });
}

// Diskografi via MBID artis. Catatan: kunci gratis hanya mengembalikan sebagian kecil data.
export async function discographyByMbid(artistMbid: string): Promise<TadbDiscographyItem[]> {
  const res = await tadbGet<{ album?: TadbDiscographyItem[] | null }>("discography-mb.php", {
    s: artistMbid,
  });
  return res?.album ?? [];
}

// Satu album via MBID release group. Identitasnya pasti karena memakai ID MusicBrainz.
export async function albumByReleaseGroupMbid(rgMbid: string): Promise<TadbAlbum | null> {
  const res = await tadbGet<{ album?: TadbAlbum[] | null }>("album-mb.php", { i: rgMbid });
  const album = res?.album?.[0] ?? null;
  // Tolak jika ID MusicBrainz yang dikembalikan jelas milik album lain.
  if (album?.strMusicBrainzID && album.strMusicBrainzID.toLowerCase() !== rgMbid.toLowerCase()) {
    return null;
  }
  return album;
}