// Fungsi murni Release Enrichment: tanpa DB dan tanpa jaringan, supaya deterministik & mudah diuji.

export const FORMAT_FAMILIES = ["vinyl", "cd", "cassette", "digital", "other"] as const;
export type FormatFamily = (typeof FORMAT_FAMILIES)[number];

const FAMILY_SET = new Set<string>(FORMAT_FAMILIES);

export type NormalizedFormat = {
  family: FormatFamily;
  label: string;
};

export function normalizeFormat(raw: string | null | undefined): NormalizedFormat | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s) return null;
  const low = s.toLowerCase();

  if (
    low.includes("vinyl") ||
    low.includes("flexi-disc") ||
    low.includes("shellac") ||
    /^(7|10|12)"$/.test(low) ||
    low === "lp"
  ) {
    return { family: "vinyl", label: low === "vinyl" ? "Vinyl" : s };
  }

  if (
    low === "cd" ||
    low.includes("cd") ||
    low.includes("sacd") ||
    low.includes("hdcd") ||
    low.includes("dualdisc")
  ) {
    return { family: "cd", label: low === "cd" ? "CD" : s };
  }

  if (low.includes("cassette") || low === "dat" || low.includes("8-track")) {
    return { family: "cassette", label: low === "cassette" ? "Cassette" : s };
  }

  if (low.includes("digital") || low.includes("download") || low.includes("streaming")) {
    return { family: "digital", label: low === "digital media" ? "Digital" : s };
  }

  return { family: "other", label: s };
}

export function summarizeReleaseFormat(media: { format?: string | null }[]): string | null {
  if (!media || media.length === 0) return null;

  const counts = new Map<string, number>();
  for (const m of media) {
    const norm = normalizeFormat(m.format);
    if (!norm) continue;
    counts.set(norm.label, (counts.get(norm.label) ?? 0) + 1);
  }
  if (counts.size === 0) return null;

  const parts: string[] = [];
  for (const [label, count] of counts.entries()) {
    parts.push(count > 1 ? `${count}×${label}` : label);
  }
  return parts.join(" + ").slice(0, 100);
}

export function primaryFormatFamily(media: { format?: string | null }[]): FormatFamily | null {
  if (!media || media.length === 0) return null;
  const families = new Set<FormatFamily>();
  for (const m of media) {
    const norm = normalizeFormat(m.format);
    if (norm) families.add(norm.family);
  }
  for (const f of FORMAT_FAMILIES) {
    if (families.has(f)) return f;
  }
  return null;
}

export function summarizeAlbumFormats(
  releases: { formatFamily?: string | null }[]
): FormatFamily[] {
  const present = new Set<FormatFamily>();
  for (const r of releases) {
    if (r.formatFamily && FAMILY_SET.has(r.formatFamily)) {
      present.add(r.formatFamily as FormatFamily);
    }
  }
  return FORMAT_FAMILIES.filter((f) => present.has(f));
}

export type RepresentativeCandidate = {
  id: string;
  mbid: string;
  status?: string | null;
  releaseDate?: string | null;
  formatFamily?: string | null;
  trackCount?: number | null;
};

// Pad tanggal parsial "1990" -> "1990-99-99" agar tanggal lengkap di tahun sama didahulukan,
// namun tahun lebih awal tetap selalu menang.
function dateSortKey(d: string | null | undefined): string {
  if (!d || !d.trim()) return "9999-99-99";
  const s = d.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-99`;
  if (/^\d{4}$/.test(s)) return `${s}-99-99`;
  return "9999-99-99";
}

export function pickRepresentativeRelease<T extends RepresentativeCandidate>(
  releases: T[]
): T | null {
  if (!releases || releases.length === 0) return null;

  return [...releases].sort((a, b) => {
    const aOff = a.status?.toLowerCase() === "official" ? 0 : 1;
    const bOff = b.status?.toLowerCase() === "official" ? 0 : 1;
    if (aOff !== bOff) return aOff - bOff;

    const aHasDate = Boolean(a.releaseDate?.trim()) ? 0 : 1;
    const bHasDate = Boolean(b.releaseDate?.trim()) ? 0 : 1;
    if (aHasDate !== bHasDate) return aHasDate - bHasDate;

    const dateCmp = dateSortKey(a.releaseDate).localeCompare(dateSortKey(b.releaseDate));
    if (dateCmp !== 0) return dateCmp;

    const aNonDig = a.formatFamily && a.formatFamily !== "digital" ? 0 : 1;
    const bNonDig = b.formatFamily && b.formatFamily !== "digital" ? 0 : 1;
    if (aNonDig !== bNonDig) return aNonDig - bNonDig;

    const aTracks = a.trackCount ?? 0;
    const bTracks = b.trackCount ?? 0;
    if (aTracks !== bTracks) return bTracks - aTracks;

    return a.mbid.localeCompare(b.mbid);
  })[0];
}

export type LabelInfoLike = {
  "catalog-number"?: string | null;
  label?: { id?: string | null; name?: string | null } | null;
};

export type NormalizedLabel = {
  name: string;
  catalogNumber: string | null;
};

export function pickPrimaryLabel(
  labelInfo: LabelInfoLike[] | null | undefined
): NormalizedLabel | null {
  if (!labelInfo || labelInfo.length === 0) return null;
  for (const item of labelInfo) {
    const name = item.label?.name?.trim();
    if (!name || name.toLowerCase() === "[no label]") continue;
    const cat = item["catalog-number"]?.trim() || null;
    return { name, catalogNumber: cat };
  }
  return null;
}

export type MbTrackLike = {
  position?: number;
  number?: string | null;
  title?: string | null;
  length?: number | null;
  recording?: { id?: string | null; length?: number | null; title?: string | null } | null;
};

export type MbMediumLike = {
  position?: number;
  format?: string | null;
  title?: string | null;
  "track-count"?: number;
  tracks?: MbTrackLike[];
};

export type MbReleasePayload = {
  id: string;
  title: string;
  date?: string | null;
  country?: string | null;
  barcode?: string | null;
  status?: string | null;
  media?: MbMediumLike[];
  "label-info"?: LabelInfoLike[];
};

export type MappedMediumRow = {
  position: number;
  format: string | null;
  title: string | null;
  trackCount: number;
  tracks: {
    position: number;
    number: string | null;
    title: string;
    lengthMs: number | null;
    recordingMbid: string | null;
  }[];
};

export type MappedReleaseData = {
  format: string | null;
  formatFamily: FormatFamily | null;
  status: string | null;
  trackCount: number | null;
  media: MappedMediumRow[];
  labels: NormalizedLabel[];
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function mapReleaseToRows(mbRelease: MbReleasePayload): MappedReleaseData {
  const rawMedia = mbRelease.media ?? [];
  const media: MappedMediumRow[] = [];

  for (let idx = 0; idx < rawMedia.length; idx++) {
    const m = rawMedia[idx];
    const pos = typeof m.position === "number" && m.position > 0 ? m.position : idx + 1;
    const rawTracks = m.tracks ?? [];
    const seenPos = new Set<number>();
    const tracks: MappedMediumRow["tracks"] = [];

    for (let tIdx = 0; tIdx < rawTracks.length; tIdx++) {
      const t = rawTracks[tIdx];
      const tPos = typeof t.position === "number" && t.position > 0 ? t.position : tIdx + 1;
      if (seenPos.has(tPos)) continue;
      seenPos.add(tPos);

      const title = (t.title?.trim() || t.recording?.title?.trim() || "Untitled").slice(0, 500);
      const rawLen = t.length ?? t.recording?.length ?? null;
      const lengthMs =
        typeof rawLen === "number" && Number.isFinite(rawLen) && rawLen >= 0
          ? Math.round(rawLen)
          : null;
      const recId = t.recording?.id && UUID_RE.test(t.recording.id) ? t.recording.id : null;

      tracks.push({
        position: tPos,
        number: t.number?.trim().slice(0, 20) || null,
        title,
        lengthMs,
        recordingMbid: recId,
      });
    }

    const trackCount =
      typeof m["track-count"] === "number" && m["track-count"] >= 0
        ? m["track-count"]
        : tracks.length;

    media.push({
      position: pos,
      format: m.format?.trim().slice(0, 100) || null,
      title: m.title?.trim().slice(0, 255) || null,
      trackCount,
      tracks,
    });
  }

  // Deduplikasi label berdasarkan (name, catalogNumber)
  const labels: NormalizedLabel[] = [];
  const seenLabels = new Set<string>();
  for (const li of mbRelease["label-info"] ?? []) {
    const name = li.label?.name?.trim().slice(0, 255);
    if (!name || name.toLowerCase() === "[no label]") continue;
    const catalogNumber = li["catalog-number"]?.trim().slice(0, 100) || null;
    const key = `${name.toLowerCase()}::${(catalogNumber ?? "").toLowerCase()}`;
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    labels.push({ name, catalogNumber });
  }

  const totalTracks =
    media.length > 0 ? media.reduce((sum, m) => sum + m.trackCount, 0) : null;

  return {
    format: summarizeReleaseFormat(media),
    formatFamily: primaryFormatFamily(media),
    status: mbRelease.status?.trim().slice(0, 30) || null,
    trackCount: totalTracks,
    media,
    labels,
  };
}

const MB_SPECIAL_COUNTRIES: Record<string, string | null> = {
  XW: "Worldwide",
  XE: "Europe",
  XC: "Czechoslovakia",
  XG: "East Germany",
  XU: null,
};

let regionNames: Intl.DisplayNames | null = null;
try {
  regionNames = new Intl.DisplayNames(["en"], { type: "region" });
} catch {
  regionNames = null;
}

export function countryLabel(code: string | null | undefined): string | null {
  if (!code || !code.trim()) return null;
  const upper = code.trim().toUpperCase();
  if (upper in MB_SPECIAL_COUNTRIES) return MB_SPECIAL_COUNTRIES[upper];
  if (/^[A-Z]{2}$/.test(upper) && regionNames) {
    try {
      return regionNames.of(upper) ?? upper;
    } catch {
      return upper;
    }
  }
  return upper;
}

export function formatDuration(ms: number | null | undefined): string | null {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return null;
  const totalSec = Math.round(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
