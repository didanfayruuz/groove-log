// Logika murni katalog: tanpa DB dan tanpa jaringan, supaya bisa diuji langsung.

export type ProviderState =
  | "success"
  | "cached"
  | "failed"
  | "rate_limited"
  | "background" // pengayaan berjalan di belakang layar
  | "skipped";

export type CatalogStatus =
  | "SUCCESS"
  | "SUCCESS_EMPTY"
  | "PARTIAL"
  | "STALE_CACHE"
  | "PROVIDER_UNAVAILABLE"
  | "RATE_LIMITED"
  | "INVALID_QUERY";

export const CATEGORIES = ["albums_eps", "albums", "eps", "live", "compilations", "all"] as const;
export type Category = (typeof CATEGORIES)[number];

// Normalisasi untuk PERBANDINGAN saja. Teks tampilan tidak diubah.
export const normName = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "");

// ---------- pemilihan artis ----------
export type ArtistCandidate = {
  mbid: string;
  name: string;
  disambiguation: string | null;
  score: number;
};
export type ArtistResolution = {
  artist: ArtistCandidate | null; // dipilih hanya jika nama/alias cocok persis
  candidates: ArtistCandidate[]; // diisi hanya jika ada >1 artis yang masuk akal
  suggestion: ArtistCandidate | null; // "Maksud kamu ...?" untuk typo
};
type MbArtistLike = {
  id: string;
  name: string;
  score?: number;
  disambiguation?: string;
  aliases?: { name: string }[];
};

const toCandidate = (a: MbArtistLike): ArtistCandidate => ({
  mbid: a.id,
  name: a.name,
  disambiguation: a.disambiguation?.trim() || null,
  score: a.score ?? 0,
});

// Kemiripan nama 0..1 (Levenshtein) untuk saran typo. Deterministik, tidak bergantung skor MB.
export function nameSimilarity(a: string, b: string): number {
  const x = normName(a);
  const y = normName(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}
const SUGGEST_MIN_SIMILARITY = 0.8;

export function resolveArtistCandidates(q: string, found: MbArtistLike[]): ArtistResolution {
  const nq = normName(q);
  if (!nq || found.length === 0) return { artist: null, candidates: [], suggestion: null };

  const exact = found.filter(
    (a) => normName(a.name) === nq || a.aliases?.some((al) => normName(al.name) === nq)
  );

  if (exact.length > 0) {
    // Beberapa artis bernama persis sama => tampilkan sebagai pilihan, artis teratas tetap dipakai.
    return {
      artist: toCandidate(exact[0]),
      candidates: exact.length > 1 ? exact.slice(0, 5).map(toCandidate) : [],
      suggestion: null,
    };
  }

  // Tidak ada yang persis. Jangan menebak diam-diam: hanya tawarkan saran bila namanya sangat mirip.
  const best = found
    .map((a) => ({ a, sim: nameSimilarity(q, a.name) }))
    .sort((p, r) => r.sim - p.sim)[0];
  return {
    artist: null,
    candidates: [],
    suggestion: best.sim >= SUGGEST_MIN_SIMILARITY ? toCandidate(best.a) : null,
  };
}

// ---------- status & pesan ----------
export function deriveStatus(args: {
  invalidQuery: boolean;
  attempted: boolean; // apakah sinkron eksternal dicoba pada request ini
  mb: ProviderState;
  tadb: ProviderState;
  total: number;
  staleCache: boolean;
}): { status: CatalogStatus; message: string | null } {
  const { invalidQuery, attempted, mb, tadb, total, staleCache } = args;

  if (invalidQuery) {
    return {
      status: "INVALID_QUERY",
      message: "Ketik minimal 2 karakter agar katalog eksternal ikut dicari.",
    };
  }

  if (mb === "failed" || mb === "rate_limited") {
    if (total > 0 || staleCache) {
      return {
        status: "STALE_CACHE",
        message:
          "Menampilkan katalog tersimpan. Pembaruan katalog eksternal sedang tidak tersedia.",
      };
    }
    return mb === "rate_limited"
      ? {
          status: "RATE_LIMITED",
          message: "Batas permintaan sumber musik tercapai. Coba lagi sebentar lagi.",
        }
      : {
          status: "PROVIDER_UNAVAILABLE",
          message: "Katalog musik sedang tidak tersedia. Coba lagi sebentar lagi.",
        };
  }

  if (total === 0) {
    return {
      status: "SUCCESS_EMPTY",
      message: "Tidak ada album yang cocok. Coba artis atau judul lain.",
    };
  }

  if (attempted && tadb === "failed") {
    return {
      status: "PARTIAL",
      message: "Sebagian sumber musik sedang tidak tersedia. Menampilkan hasil yang tersedia.",
    };
  }

  return { status: "SUCCESS", message: null };
}

// Nilai lama `external` dipertahankan agar frontend lama tidak rusak.
export const legacyExternal = (mb: ProviderState, attempted: boolean) =>
  !attempted && mb === "skipped"
    ? ("skipped" as const)
    : mb === "failed" || mb === "rate_limited"
      ? ("unavailable" as const)
      : mb === "cached"
        ? ("cached" as const)
        : mb === "skipped"
          ? ("skipped" as const)
          : ("fresh" as const);

// Prioritas saat menggabungkan beberapa langkah MusicBrainz menjadi satu status.
const RANK: Record<ProviderState, number> = {
  rate_limited: 5,
  failed: 4,
  success: 3,
  background: 2,
  cached: 1,
  skipped: 0,
};
export const worstState = (...s: ProviderState[]): ProviderState =>
  s.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), "skipped" as ProviderState);

// ---------- label tipe & URL gambar ----------
export function albumTypeLabel(primary: string | null, secondary: string[] | null): string | null {
  if (secondary && secondary.length > 0) return secondary[0];
  return primary ?? null;
}

// Hanya terima gambar https dari domain TheAudioDB. Jangan percaya URL sembarang.
export function safeImageUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  try {
    const u = new URL(raw.trim());
    const hostOk = u.hostname === "theaudiodb.com" || u.hostname.endsWith(".theaudiodb.com");
    return u.protocol === "https:" && hostOk ? u.toString() : null;
  } catch {
    return null;
  }
}