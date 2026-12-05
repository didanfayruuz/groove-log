import { env } from "../../config/env";
import type { MbReleasePayload } from "./enrichment/enrichment.logic";

const MB_BASE = "https://musicbrainz.org/ws/2";
const MIN_GAP_MS = 1100; // batas MB: 1 request/detik
const TIMEOUT_MS = 10_000;
const MAX_PENDING = 8; // antrean penuh = langsung gagal, jangan menumpuk

export type MbTag = { name: string; count: number };
export type MbArtistCredit = {
  name: string;
  artist: { id: string; name: string; "sort-name"?: string };
};
export type MbRelease = {
  id: string;
  title: string;
  date?: string;
  country?: string;
  barcode?: string;
  status?: string;
};
export type MbReleaseGroup = {
  id: string;
  title: string;
  "primary-type"?: string | null;
  "secondary-types"?: string[];
  "first-release-date"?: string;
  "artist-credit"?: MbArtistCredit[];
  tags?: MbTag[];
  genres?: MbTag[];
  releases?: MbRelease[];
};
export type MbSearchResponse = {
  count: number;
  offset: number;
  "release-groups": MbReleaseGroup[];
};
export type MbArtist = {
  id: string;
  name: string;
  "sort-name"?: string;
  score?: number;
  disambiguation?: string;
  aliases?: { name: string }[];
};
export type MbArtistSearchResponse = { count: number; offset: number; artists: MbArtist[] };
export type MbBrowseResponse = {
  "release-group-count": number;
  "release-group-offset": number;
  "release-groups": MbReleaseGroup[];
};
export type MbReleaseBrowseResponse = {
  "release-count": number;
  "release-offset": number;
  releases: MbReleasePayload[];
};

export type MbErrorKind = "timeout" | "rate_limited" | "http" | "parse" | "queue_full" | "network";

export class MusicBrainzError extends Error {
  constructor(
    public status: number | null,
    message: string,
    public kind: MbErrorKind = "http"
  ) {
    super(message);
  }
}

export const isMbRateLimited = (err: unknown) =>
  err instanceof MusicBrainzError && (err.kind === "rate_limited" || err.status === 429 || err.status === 503);

// ---- antrean: satu request per 1,1 detik untuk seluruh proses ----
let chain: Promise<unknown> = Promise.resolve();
let lastStart = 0;
let pending = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function schedule<T>(task: () => Promise<T>): Promise<T> {
  if (pending >= MAX_PENDING) {
    return Promise.reject(new MusicBrainzError(null, "Antrean MusicBrainz penuh", "queue_full"));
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

async function mbGet<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const url = new URL(`${MB_BASE}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("fmt", "json");

  return schedule(async () => {
    if (env.NODE_ENV === "development") console.log("[mb]", url.pathname + url.search);

    for (let attempt = 0; attempt < 3; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": env.MB_USER_AGENT, Accept: "application/json" },
          signal: ctrl.signal,
        });
        if ((res.status === 503 || res.status === 429) && attempt < 2) {
          const retryAfter = Number(res.headers.get("retry-after"));
          const waitMs =
            Number.isFinite(retryAfter) && retryAfter > 0
              ? Math.min(retryAfter, 10) * 1000
              : 2000 * (attempt + 1);
          await sleep(waitMs);
          continue;
        }
        if (res.status === 503 || res.status === 429) {
          throw new MusicBrainzError(res.status, `MusicBrainz ${res.status}`, "rate_limited");
        }
        if (!res.ok) throw new MusicBrainzError(res.status, `MusicBrainz ${res.status}`, "http");
        try {
          return (await res.json()) as T;
        } catch {
          throw new MusicBrainzError(res.status, "MusicBrainz JSON tidak valid", "parse");
        }
      } catch (err) {
        if (err instanceof MusicBrainzError) throw err;
        const isAbort = (err as Error).name === "AbortError";
        throw new MusicBrainzError(
          null,
          `MusicBrainz gagal: ${(err as Error).message}`,
          isAbort ? "timeout" : "network"
        );
      } finally {
        clearTimeout(timer);
        lastStart = Date.now();
      }
    }
    throw new MusicBrainzError(503, "MusicBrainz sibuk", "rate_limited");
  });
}

// ---- query Lucene ----
const escapePhrase = (s: string) =>
  s.trim().replace(/\s+/g, " ").slice(0, 120).replace(/([\\"])/g, "\\$1");

function buildTitleQuery(q: string) {
  return `releasegroup:"${escapePhrase(q)}" AND (primarytype:album OR primarytype:ep)`;
}

export function searchReleaseGroups(q: string, limit = 25, offset = 0) {
  return mbGet<MbSearchResponse>("release-group", {
    query: buildTitleQuery(q),
    limit,
    offset,
  });
}

export function searchArtists(q: string, limit = 5) {
  const phrase = escapePhrase(q);
  return mbGet<MbArtistSearchResponse>("artist", {
    query: `artist:"${phrase}" OR alias:"${phrase}"`,
    limit,
  });
}

export function searchArtistsFuzzy(q: string, limit = 5) {
  const terms = q
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean)
    .slice(0, 6)
    .map((t) => `${t}~`)
    .join(" ");
  return mbGet<MbArtistSearchResponse>("artist", { query: `artist:(${terms})`, limit });
}

export function browseArtistReleaseGroups(artistMbid: string, offset = 0, limit = 100) {
  return mbGet<MbBrowseResponse>("release-group", {
    artist: artistMbid,
    type: "album|ep",
    "release-group-status": "website-default",
    inc: "artist-credits genres",
    limit,
    offset,
  });
}

export function lookupReleaseGroup(mbid: string) {
  return mbGet<MbReleaseGroup>(`release-group/${mbid}`, { inc: "artists releases genres" });
}

// ---- Release Enrichment ----
export function browseReleasesByReleaseGroup(rgMbid: string, offset = 0, limit = 100) {
  return mbGet<MbReleaseBrowseResponse>("release", {
    "release-group": rgMbid,
    inc: "labels media",
    limit,
    offset,
  });
}

export function lookupRelease(releaseMbid: string) {
  return mbGet<MbReleasePayload>(`release/${releaseMbid}`, {
    inc: "recordings media labels",
  });
}