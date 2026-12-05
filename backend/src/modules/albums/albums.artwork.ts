import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "../../db";
import { albumArtists, albums, artists } from "../../db/schema";
import { readCache, writeCache } from "./albums.cache";
import { normName, safeImageUrl } from "./albums.logic";
import {
  albumByReleaseGroupMbid,
  discographyByMbid,
  TheAudioDbError,
  type TadbAlbum,
} from "./theaudiodb.client";

const ARTIST_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FOUND_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const NOT_FOUND_TTL_MS = 7 * 24 * 60 * 60 * 1000; // "tidak ada" juga di-cache
const MAX_ENRICH_PER_RUN = 12;

const running = new Set<string>();

// Isi hanya yang kosong. Data MusicBrainz tidak pernah ditimpa oleh TheAudioDB.
async function applyTadbAlbum(rgMbid: string, a: TadbAlbum) {
  const thumb = safeImageUrl(a.strAlbumThumb);
  const desc = a.strDescriptionEN?.trim().slice(0, 4000) || null;

  await db
    .update(albums)
    .set({
      ...(a.idAlbum
        ? { theAudioDbAlbumId: sql`coalesce(${albums.theAudioDbAlbumId}, ${a.idAlbum})` }
        : {}),
      ...(thumb
        ? { fallbackCoverUrl: sql`coalesce(${albums.fallbackCoverUrl}, ${thumb})` }
        : {}),
      ...(desc ? { description: sql`coalesce(${albums.description}, ${desc})` } : {}),
      ...(thumb || desc ? { metadataSource: "merged" } : {}),
    })
    .where(eq(albums.mbid, rgMbid));
}

async function enrichArtist(artist: { mbid: string; name: string }) {
  const doneKey = `tadb:artist-enrich:${artist.mbid}`;
  if ((await readCache(doneKey))?.fresh) return;

  // 1) Diskografi via MBID: dipakai mendeteksi celah antara TheAudioDB dan katalog lokal.
  try {
    const known = await discographyByMbid(artist.mbid);
    const local = await db
      .select({ title: albums.title })
      .from(albums)
      .innerJoin(albumArtists, eq(albumArtists.albumId, albums.id))
      .innerJoin(artists, eq(artists.id, albumArtists.artistId))
      .where(eq(artists.mbid, artist.mbid));
    const localSet = new Set(local.map((l) => normName(l.title)));
    const gaps = known.map((k) => k.strAlbum ?? "").filter((t) => t && !localSet.has(normName(t)));
    if (gaps.length > 0) {
      // Hanya dicatat. Album tanpa MBID tidak disisipkan (kolom albums.mbid wajib terisi).
      console.log(`[theaudiodb] ${artist.name}: ${gaps.length} judul tidak ada di katalog lokal:`, gaps);
    }
  } catch (err) {
    console.error("[theaudiodb] discography-mb gagal:", (err as Error).message);
  }

  // 2) Satu panggilan per album inti (hasilnya di-cache). BUKAN per kartu hasil pencarian.
  const rows = await db
    .select({ mbid: albums.mbid })
    .from(albums)
    .innerJoin(albumArtists, eq(albumArtists.albumId, albums.id))
    .innerJoin(artists, eq(artists.id, albumArtists.artistId))
    .where(
      and(
        eq(artists.mbid, artist.mbid),
        isNull(albums.fallbackCoverUrl),
        sql`${albums.secondaryTypes} is not null and cardinality(${albums.secondaryTypes}) = 0`,
        sql`${albums.primaryType} in ('Album', 'EP')`
      )
    )
    .orderBy(sql`${albums.releaseYear} asc nulls last`, asc(albums.title))
    .limit(MAX_ENRICH_PER_RUN);

  for (const row of rows) {
    const key = `tadb:album-mb:${row.mbid}`;
    if ((await readCache(key))?.fresh) continue;
    try {
      const album = await albumByReleaseGroupMbid(row.mbid);
      if (album) await applyTadbAlbum(row.mbid, album);
      await writeCache(key, { found: Boolean(album) }, album ? FOUND_TTL_MS : NOT_FOUND_TTL_MS);
    } catch (err) {
      console.error("[theaudiodb] album-mb gagal:", (err as Error).message);
      // Provider bermasalah: berhenti, coba lagi di sinkron berikutnya.
      if (err instanceof TheAudioDbError) return;
    }
  }

  await writeCache(doneKey, { checked: rows.length }, ARTIST_TTL_MS);
}

// Fire-and-forget: tidak pernah memperlambat atau menggagalkan respons pencarian.
export function scheduleArtworkEnrichment(artist: { mbid: string; name: string }) {
  if (running.has(artist.mbid)) return;
  running.add(artist.mbid);
  void enrichArtist(artist)
    .catch((err) => console.error("[theaudiodb] pengayaan gagal:", err))
    .finally(() => running.delete(artist.mbid));
}

// Dipakai halaman detail: lengkapi satu album bila belum pernah dicek.
export function scheduleAlbumEnrichment(rgMbid: string) {
  const key = `tadb:album-mb:${rgMbid}`;
  void (async () => {
    if ((await readCache(key))?.fresh) return;
    const album = await albumByReleaseGroupMbid(rgMbid);
    if (album) await applyTadbAlbum(rgMbid, album);
    await writeCache(key, { found: Boolean(album) }, album ? FOUND_TTL_MS : NOT_FOUND_TTL_MS);
  })().catch((err) => console.error("[theaudiodb] detail album gagal:", (err as Error).message));
}