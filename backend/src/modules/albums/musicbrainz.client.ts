import { env } from "../../config/env";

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

export class MusicBrainzError extends Error {
  constructor(public status: number | null, message: string) {
    super(message);
  }
}

// ---- antrean: satu request per 1,1 detik untuk seluruh proses ----
let chain: Promise<unknown> = Promise.resolve();
let lastStart = 0;
let pending = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function schedule<T>(task: () => Promise<T>): Promise<T> {
  if (pending >= MAX_PENDING) {
    return Promise.reject(new MusicBrainzError(null, "Antrean MusicBrainz penuh"));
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

    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": env.MB_USER_AGENT, Accept: "application/json" },
          signal: ctrl.signal,
        });
        // 503/429 = kena throttle. Coba sekali lagi setelah jeda.
        if ((res.status === 503 || res.status === 429) && attempt === 0) {
          await sleep(2000);
          continue;
        }
        if (!res.ok) throw new MusicBrainzError(res.status, `MusicBrainz ${res.status}`);
        return (await res.json()) as T;
      } catch (err) {
        if (err instanceof MusicBrainzError) throw err;
        throw new MusicBrainzError(null, `MusicBrainz gagal: ${(err as Error).message}`);
      } finally {
        clearTimeout(timer);
        lastStart = Date.now();
      }
    }
    throw new MusicBrainzError(503, "MusicBrainz sibuk");
  });
}

// ---- query Lucene ----
const escapeLucene = (s: string) => s.replace(/([+\-&|!(){}\[\]^"~*?:\\/])/g, "\\$1");

function buildSearchQuery(q: string) {
  const tokens = q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .map(escapeLucene)
    .join(" ");
  return `(releasegroup:(${tokens}) OR artist:(${tokens})) AND (primarytype:album OR primarytype:ep)`;
}

export function searchReleaseGroups(q: string, limit = 25, offset = 0) {
  return mbGet<MbSearchResponse>("release-group", {
    query: buildSearchQuery(q),
    limit,
    offset,
  });
}

export function lookupReleaseGroup(mbid: string) {
  // spasi akan dikirim sebagai "+", sesuai format `inc` MusicBrainz
  return mbGet<MbReleaseGroup>(`release-group/${mbid}`, { inc: "artists releases genres" });
}