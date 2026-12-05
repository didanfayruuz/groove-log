import { eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { albums, releaseLabels, releaseMedia, releases, tracks } from "../../../db/schema";
import { readCache, writeCache } from "../albums.cache";
import { dedupe } from "../albums.discovery";
import { upsertAlbumDetail } from "../albums.sync";
import {
  browseReleasesByReleaseGroup,
  lookupRelease,
  lookupReleaseGroup,
  MusicBrainzError,
} from "../musicbrainz.client";
import {
  mapReleaseToRows,
  pickRepresentativeRelease,
  summarizeAlbumFormats,
  type MbReleasePayload,
} from "./enrichment.logic";

const ENRICH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari
const NEGATIVE_TTL_MS = 15 * 60 * 1000; // 15 menit jika gagal
const MAX_BROWSE_PAGES = 2; // maks 200 release per album

export type EnrichmentStatus = "complete" | "partial" | "pending" | "unavailable" | "skipped";
export type EnrichmentResult = { status: EnrichmentStatus; syncedAt: Date | null };

const isStale = (d: Date | null) => !d || Date.now() - d.getTime() > ENRICH_TTL_MS;
const cleanDate = (d?: string | null) => (d && /^\d{4}(-\d{2}){0,2}$/.test(d) ? d : null);

function logFailure(scope: string, id: string, err: unknown) {
  const kind = err instanceof MusicBrainzError ? err.kind : "unknown";
  const status = err instanceof MusicBrainzError ? err.status : null;
  console.error(`[enrichment] ${scope} gagal (id=${id}, kind=${kind}, status=${status}):`, (err as Error).message);
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function upsertReleaseAndChildren(
  tx: Tx,
  albumId: string,
  mbRel: MbReleasePayload,
  includeTracks: boolean
): Promise<string> {
  const mapped = mapReleaseToRows(mbRel);

  const [rel] = await tx
    .insert(releases)
    .values({
      mbid: mbRel.id,
      albumId,
      title: mbRel.title.slice(0, 255),
      releaseDate: cleanDate(mbRel.date),
      country: mbRel.country?.slice(0, 10) ?? null,
      barcode: mbRel.barcode?.slice(0, 50) || null,
      format: mapped.format,
      formatFamily: mapped.formatFamily,
      status: mapped.status,
      trackCount: mapped.trackCount,
      ...(includeTracks ? { enrichedAt: new Date() } : {}),
    })
    .onConflictDoUpdate({
      target: releases.mbid,
      set: {
        title: sql`coalesce(excluded.title, ${releases.title})`,
        releaseDate: sql`coalesce(excluded.release_date, ${releases.releaseDate})`,
        country: sql`coalesce(excluded.country, ${releases.country})`,
        barcode: sql`coalesce(excluded.barcode, ${releases.barcode})`,
        format: sql`coalesce(excluded.format, ${releases.format})`,
        formatFamily: sql`coalesce(excluded.format_family, ${releases.formatFamily})`,
        status: sql`coalesce(excluded.status, ${releases.status})`,
        trackCount: sql`coalesce(excluded.track_count, ${releases.trackCount})`,
        ...(includeTracks ? { enrichedAt: new Date() } : {}),
      },
    })
    .returning({ id: releases.id });

  // Labels: hapus lalu sisipkan dalam transaksi agar idempoten & tidak ada duplikat
  if (mapped.labels.length > 0) {
    await tx.delete(releaseLabels).where(eq(releaseLabels.releaseId, rel.id));
    await tx
      .insert(releaseLabels)
      .values(
        mapped.labels.map((l) => ({
          releaseId: rel.id,
          labelName: l.name,
          catalogNumber: l.catalogNumber,
        }))
      )
      .onConflictDoNothing();
  }

  // Media (& tracks jika includeTracks=true)
  for (const m of mapped.media) {
    const [mediaRow] = await tx
      .insert(releaseMedia)
      .values({
        releaseId: rel.id,
        position: m.position,
        format: m.format,
        title: m.title,
        trackCount: m.trackCount,
      })
      .onConflictDoUpdate({
        target: [releaseMedia.releaseId, releaseMedia.position],
        set: {
          format: sql`coalesce(excluded.format, ${releaseMedia.format})`,
          title: sql`coalesce(excluded.title, ${releaseMedia.title})`,
          trackCount: excludedTrackCount(m.trackCount),
        },
      })
      .returning({ id: releaseMedia.id });

    if (includeTracks && m.tracks.length > 0) {
      // Ganti semua track medium ini agar tidak ada track yatim saat sinkron ulang
      await tx.delete(tracks).where(eq(tracks.releaseMediaId, mediaRow.id));
      await tx.insert(tracks).values(
        m.tracks.map((t) => ({
          releaseMediaId: mediaRow.id,
          position: t.position,
          number: t.number,
          title: t.title,
          lengthMs: t.lengthMs,
          recordingMbid: t.recordingMbid,
        }))
      );
    }
  }

  return rel.id;
}

const excludedTrackCount = (n: number) =>
  n > 0 ? n : sql`${releaseMedia.trackCount}`;

// ---------- Sinkron tracklist satu release (lazy) ----------
export async function enrichRelease(releaseId: string): Promise<EnrichmentResult> {
  const [rel] = await db
    .select({
      id: releases.id,
      mbid: releases.mbid,
      albumId: releases.albumId,
      enrichedAt: releases.enrichedAt,
    })
    .from(releases)
    .where(eq(releases.id, releaseId))
    .limit(1);

  if (!rel) return { status: "skipped", syncedAt: null };
  if (!isStale(rel.enrichedAt)) return { status: "complete", syncedAt: rel.enrichedAt };

  const failKey = `enrich:fail:release:${releaseId}`;
  if ((await readCache(failKey))?.fresh) {
    return { status: rel.enrichedAt ? "partial" : "unavailable", syncedAt: rel.enrichedAt };
  }

  return dedupe(`enrich:release:${releaseId}`, async () => {
    try {
      const mbRel = await lookupRelease(rel.mbid);
      await db.transaction(async (tx) => {
        await upsertReleaseAndChildren(tx, rel.albumId, mbRel, true);
      });
      return { status: "complete" as const, syncedAt: new Date() };
    } catch (err) {
      logFailure("enrichRelease", releaseId, err);
      await writeCache(failKey, { failedAt: Date.now() }, NEGATIVE_TTL_MS);
      return {
        status: rel.enrichedAt ? ("partial" as const) : ("unavailable" as const),
        syncedAt: rel.enrichedAt,
      };
    }
  });
}

// ---------- Sinkron media, label, format, & tracklist representatif album ----------
export async function enrichAlbum(albumId: string): Promise<EnrichmentResult> {
  const [album] = await db
    .select({
      id: albums.id,
      mbid: albums.mbid,
      detailSyncedAt: albums.detailSyncedAt,
      enrichedAt: albums.enrichedAt,
      representativeReleaseId: albums.representativeReleaseId,
    })
    .from(albums)
    .where(eq(albums.id, albumId))
    .limit(1);

  if (!album || !album.mbid) return { status: "skipped", syncedAt: null };
  if (!isStale(album.enrichedAt)) return { status: "complete", syncedAt: album.enrichedAt };

  const failKey = `enrich:fail:album:${albumId}`;
  if ((await readCache(failKey))?.fresh) {
    return { status: album.enrichedAt ? "partial" : "unavailable", syncedAt: album.enrichedAt };
  }

  return dedupe(`enrich:album:${albumId}`, async () => {
    try {
      // 1. Pastikan daftar release dasar sudah tersinkron bila detailSyncedAt basi
      if (isStale(album.detailSyncedAt)) {
        try {
          await upsertAlbumDetail(await lookupReleaseGroup(album.mbid));
        } catch (err) {
          logFailure("lookupReleaseGroup", albumId, err);
        }
      }

      // 2. Browse releases (media + labels) dengan paging terbatas
      const allMbReleases: MbReleasePayload[] = [];
      let offset = 0;
      let totalCount = 0;
      for (let page = 0; page < MAX_BROWSE_PAGES; page++) {
        const res = await browseReleasesByReleaseGroup(album.mbid, offset, 100);
        const batch = res.releases ?? [];
        totalCount = res["release-count"] ?? batch.length;
        allMbReleases.push(...batch);
        offset += batch.length;
        if (batch.length === 0 || offset >= totalCount) break;
      }
      const truncated = totalCount > allMbReleases.length;

      // 3. Upsert semua release + media + labels dalam satu transaksi
      await db.transaction(async (tx) => {
        for (const mbRel of allMbReleases) {
          await upsertReleaseAndChildren(tx, album.id, mbRel, false);
        }

        const relRows = await tx
          .select({
            id: releases.id,
            mbid: releases.mbid,
            status: releases.status,
            releaseDate: releases.releaseDate,
            formatFamily: releases.formatFamily,
            trackCount: releases.trackCount,
          })
          .from(releases)
          .where(eq(releases.albumId, album.id));

        const formatFamilies = summarizeAlbumFormats(relRows);
        const rep = pickRepresentativeRelease(relRows);

        await tx
          .update(albums)
          .set({
            formatFamilies,
            representativeReleaseId: rep?.id ?? null,
            enrichmentTruncated: truncated,
            enrichedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(albums.id, album.id));
      });

      // 4. Sinkron tracklist dari release representatif
      const [updated] = await db
        .select({ representativeReleaseId: albums.representativeReleaseId, enrichedAt: albums.enrichedAt })
        .from(albums)
        .where(eq(albums.id, album.id))
        .limit(1);

      if (updated?.representativeReleaseId) {
        const trackRes = await enrichRelease(updated.representativeReleaseId);
        if (trackRes.status !== "complete") {
          return { status: "partial", syncedAt: updated.enrichedAt };
        }
      }

      return { status: "complete", syncedAt: updated?.enrichedAt ?? new Date() };
    } catch (err) {
      logFailure("enrichAlbum", albumId, err);
      await writeCache(failKey, { failedAt: Date.now() }, NEGATIVE_TTL_MS);
      return {
        status: album.enrichedAt ? "partial" : "unavailable",
        syncedAt: album.enrichedAt,
      };
    }
  });
}