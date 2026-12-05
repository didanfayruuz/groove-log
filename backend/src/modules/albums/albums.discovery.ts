import { eq } from "drizzle-orm";
import { db } from "../../db";
import { artists } from "../../db/schema";
import { scheduleArtworkEnrichment } from "./albums.artwork";
import { readCache, writeCache } from "./albums.cache";
import {
  normName,
  resolveArtistCandidates,
  worstState,
  type ArtistCandidate,
  type ArtistResolution,
  type ProviderState,
} from "./albums.logic";
import { upsertReleaseGroups } from "./albums.sync";
import {
  browseArtistReleaseGroups,
  isMbRateLimited,
  searchArtists,
  searchArtistsFuzzy,
  searchReleaseGroups,
} from "./musicbrainz.client";
import { tadbRecentlyFailed } from "./theaudiodb.client";

const ARTIST_HIT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ARTIST_MISS_TTL_MS = 60 * 60 * 1000; // "tidak ketemu" cukup 1 jam
const DISCOGRAPHY_TTL_MS = 24 * 60 * 60 * 1000;
const TITLE_SEARCH_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_BROWSE_PAGES = 3; // 3 x 100 release group per artis

// Request yang sama dan bersamaan cukup memanggil provider sekali
const inflight = new Map<string, Promise<unknown>>();
export function dedupe<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;
  const p = fn().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export const normalizeQuery = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const failState = (err: unknown): ProviderState => (isMbRateLimited(err) ? "rate_limited" : "failed");

export type SyncOutcome = {
  attempted: boolean;
  mb: ProviderState;
  tadb: ProviderState;
  staleCache: boolean;
  artist: ArtistCandidate | null;
  candidates: ArtistCandidate[];
  suggestion: ArtistCandidate | null;
};

// ---------- langkah 1: resolve artis ----------
async function resolveArtist(q: string, allowNetwork: boolean) {
  const key = `mb:artist-search:${normalizeQuery(q)}`;
  const cached = await readCache<ArtistResolution>(key);
  if (cached && (cached.fresh || !allowNetwork)) {
    return { resolution: cached.payload, state: "cached" as ProviderState, stale: false };
  }
  if (!allowNetwork) return { resolution: null, state: "skipped" as ProviderState, stale: false };

  return dedupe(key, async () => {
    try {
      const res = await searchArtists(q, 5);
      let resolution = resolveArtistCandidates(q, res.artists ?? []);
      // Tidak ada yang persis & tidak ada saran: coba sekali pencarian fuzzy khusus untuk saran typo.
      if (!resolution.artist && !resolution.suggestion && normName(q).length >= 4) {
        const fuzzy = await searchArtistsFuzzy(q, 5);
        resolution = {
          ...resolution,
          suggestion: resolveArtistCandidates(q, fuzzy.artists ?? []).suggestion,
        };
      }
      await writeCache(key, resolution, resolution.artist ? ARTIST_HIT_TTL_MS : ARTIST_MISS_TTL_MS);
      return { resolution, state: "success" as ProviderState, stale: false };
    } catch (err) {
      console.error("[musicbrainz] cari artis gagal:", err);
      return cached
        ? { resolution: cached.payload, state: failState(err), stale: true }
        : { resolution: null, state: failState(err), stale: false };
    }
  });
}

// ---------- langkah 2: browse diskografi berdasarkan MBID ----------
async function syncArtistDiscography(
  artist: { mbid: string; name: string },
  allowNetwork: boolean
): Promise<{ state: ProviderState; stale: boolean }> {
  const key = `mb:artist-rgs:${artist.mbid}`;
  const cached = await readCache(key);
  if (cached?.fresh) return { state: "cached", stale: false };
  if (!allowNetwork) return { state: cached ? "cached" : "skipped", stale: false };

  return dedupe(key, async () => {
    try {
      let offset = 0;
      let total = 0;
      let stored = 0;
      for (let page = 0; page < MAX_BROWSE_PAGES; page++) {
        const res = await browseArtistReleaseGroups(artist.mbid, offset, 100);
        const items = res["release-groups"] ?? [];
        total = res["release-group-count"] ?? items.length;
        await upsertReleaseGroups(items, {
          fallbackArtist: { id: artist.mbid, name: artist.name },
        });
        stored += items.length;
        offset += items.length;
        if (items.length === 0 || offset >= total) break;
      }
      await writeCache(key, { total, stored }, DISCOGRAPHY_TTL_MS);
      scheduleArtworkEnrichment(artist); // TheAudioDB di belakang layar
      return { state: "success" as ProviderState, stale: false };
    } catch (err) {
      console.error("[musicbrainz] browse diskografi gagal:", err);
      return { state: failState(err), stale: Boolean(cached) };
    }
  });
}

// ---------- fallback: pencarian judul (hanya jika tidak ada artis yang cocok) ----------
async function syncTitleSearch(q: string, allowNetwork: boolean) {
  const key = `mb:rg-search:${normalizeQuery(q)}`;
  const cached = await readCache(key);
  if (cached?.fresh) return { state: "cached" as ProviderState, stale: false };
  if (!allowNetwork) return { state: (cached ? "cached" : "skipped") as ProviderState, stale: false };

  return dedupe(key, async () => {
    try {
      const res = await searchReleaseGroups(q, 25, 0);
      const items = res["release-groups"] ?? [];
      await upsertReleaseGroups(items);
      await writeCache(key, { total: res.count, stored: items.length }, TITLE_SEARCH_TTL_MS);
      return { state: "success" as ProviderState, stale: false };
    } catch (err) {
      console.error("[musicbrainz] cari judul gagal:", err);
      return { state: failState(err), stale: Boolean(cached) };
    }
  });
}

// ---------- orkestrasi ----------
// allowNetwork=false (halaman >1): hanya membaca cache, tidak memanggil provider.
export async function syncCatalog(args: {
  q?: string;
  artistMbid?: string;
  allowNetwork: boolean;
}): Promise<SyncOutcome> {
  const { q, artistMbid, allowNetwork } = args;
  const out: SyncOutcome = {
    attempted: false,
    mb: "skipped",
    tadb: "skipped",
    staleCache: false,
    artist: null,
    candidates: [],
    suggestion: null,
  };

  let resolveState: ProviderState = "skipped";

  if (artistMbid) {
    // Artis dipilih eksplisit oleh user: lewati pencarian artis.
    const [row] = await db
      .select({ name: artists.name })
      .from(artists)
      .where(eq(artists.mbid, artistMbid))
      .limit(1);
    out.artist = { mbid: artistMbid, name: row?.name ?? q ?? "", disambiguation: null, score: 100 };
  } else if (q) {
    const r = await resolveArtist(q, allowNetwork);
    resolveState = r.state;
    out.staleCache ||= r.stale;
    if (r.resolution) {
      out.artist = r.resolution.artist;
      out.candidates = r.resolution.candidates;
      out.suggestion = r.resolution.suggestion;
    }
    if (allowNetwork) out.attempted = true;
  }

  let syncState: ProviderState = "skipped";
  if (out.artist) {
    const r = await syncArtistDiscography(out.artist, allowNetwork);
    syncState = r.state;
    out.staleCache ||= r.stale;
    if (allowNetwork) out.attempted = true;
  } else if (q && (resolveState === "success" || resolveState === "cached")) {
    // Artis dipastikan tidak cocok persis: baru cari berdasarkan judul album.
    const r = await syncTitleSearch(q, allowNetwork);
    syncState = r.state;
    out.staleCache ||= r.stale;
    if (allowNetwork) out.attempted = true;
  }

  out.mb = worstState(resolveState, syncState);
  out.tadb = out.artist && allowNetwork ? (tadbRecentlyFailed() ? "failed" : "background") : "skipped";
  return out;
}