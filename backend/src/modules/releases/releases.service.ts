import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { releaseLabels, releaseMedia, releases, tracks } from "../../db/schema";
import { AppError } from "../../middleware/error";
import { countryLabel } from "../albums/enrichment/enrichment.logic";
import { enrichRelease } from "../albums/enrichment/enrichment.service";

export async function getReleaseDetail(id: string) {
  const [exists] = await db
    .select({ id: releases.id })
    .from(releases)
    .where(eq(releases.id, id))
    .limit(1);
  if (!exists) throw new AppError(404, "Release tidak ditemukan", "RELEASE_NOT_FOUND");

  const enrichment = await enrichRelease(id);

  const [rel] = await db
    .select({
      id: releases.id,
      albumId: releases.albumId,
      mbid: releases.mbid,
      title: releases.title,
      releaseDate: releases.releaseDate,
      country: releases.country,
      barcode: releases.barcode,
      format: releases.format,
      formatFamily: releases.formatFamily,
      status: releases.status,
      trackCount: releases.trackCount,
    })
    .from(releases)
    .where(eq(releases.id, id))
    .limit(1);

  const [labelRows, mediaRows] = await Promise.all([
    db
      .select({ name: releaseLabels.labelName, catalogNumber: releaseLabels.catalogNumber })
      .from(releaseLabels)
      .where(eq(releaseLabels.releaseId, id)),
    db
      .select({
        id: releaseMedia.id,
        position: releaseMedia.position,
        format: releaseMedia.format,
        title: releaseMedia.title,
        trackCount: releaseMedia.trackCount,
      })
      .from(releaseMedia)
      .where(eq(releaseMedia.releaseId, id))
      .orderBy(asc(releaseMedia.position)),
  ]);

  const mediaIds = mediaRows.map((m) => m.id);
  const trackRows = mediaIds.length
    ? await db
        .select({
          releaseMediaId: tracks.releaseMediaId,
          position: tracks.position,
          number: tracks.number,
          title: tracks.title,
          lengthMs: tracks.lengthMs,
        })
        .from(tracks)
        .where(inArray(tracks.releaseMediaId, mediaIds))
        .orderBy(asc(tracks.position))
    : [];

  const trackMap = new Map<
    string,
    { position: number; number: string | null; title: string; lengthMs: number | null }[]
  >();
  for (const t of trackRows) {
    const list = trackMap.get(t.releaseMediaId) ?? [];
    list.push({ position: t.position, number: t.number, title: t.title, lengthMs: t.lengthMs });
    trackMap.set(t.releaseMediaId, list);
  }

  return {
    id: rel.id,
    albumId: rel.albumId,
    mbid: rel.mbid,
    title: rel.title,
    releaseDate: rel.releaseDate,
    country: rel.country,
    countryName: countryLabel(rel.country),
    barcode: rel.barcode,
    format: rel.format,
    formatFamily: rel.formatFamily,
    status: rel.status,
    trackCount: rel.trackCount,
    labels: labelRows,
    media: mediaRows.map((m) => ({
      position: m.position,
      format: m.format,
      title: m.title,
      trackCount: m.trackCount,
      tracks: trackMap.get(m.id) ?? [],
    })),
    enrichment: {
      status: enrichment.status,
      syncedAt: enrichment.syncedAt,
    },
  };
}