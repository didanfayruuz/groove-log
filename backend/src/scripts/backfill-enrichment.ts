import "dotenv/config";
import { asc, eq, isNull } from "drizzle-orm";
import { db } from "../db";
import { albums } from "../db/schema";
import { enrichAlbum } from "../modules/albums/enrichment/enrichment.service";

function parseArgs() {
  const args = process.argv.slice(2);
  let limit = 20;
  let onlyMissing = true;
  let albumId: string | null = null;
  let dryRun = false;
  let allowProd = false;

  for (const a of args) {
    if (a.startsWith("--limit=")) limit = Math.max(1, Number(a.slice(8)) || 20);
    else if (a === "--all") onlyMissing = false;
    else if (a === "--only-missing") onlyMissing = true;
    else if (a.startsWith("--album=")) albumId = a.slice(8).trim();
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--allow-production") allowProd = true;
  }
  return { limit, onlyMissing, albumId, dryRun, allowProd };
}

async function main() {
  const opts = parseArgs();

  if (process.env.NODE_ENV === "production" && !opts.allowProd) {
    console.error("Ditolak: jalankan dengan --allow-production jika benar-benar di production.");
    process.exit(1);
  }

  const rows = opts.albumId
    ? await db
        .select({ id: albums.id, title: albums.title, enrichedAt: albums.enrichedAt })
        .from(albums)
        .where(eq(albums.id, opts.albumId))
        .limit(1)
    : await db
        .select({ id: albums.id, title: albums.title, enrichedAt: albums.enrichedAt })
        .from(albums)
        .where(opts.onlyMissing ? isNull(albums.enrichedAt) : undefined)
        .orderBy(asc(albums.createdAt))
        .limit(opts.limit);

  console.log(`Target backfill: ${rows.length} album (dryRun=${opts.dryRun})`);
  if (opts.dryRun) {
    rows.forEach((r, i) => console.log(`  ${i + 1}. ${r.title} (${r.id})`));
    process.exit(0);
  }

  let ok = 0;
  let partial = 0;
  let failed = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const res = await enrichAlbum(r.id);
    console.log(`[${i + 1}/${rows.length}] ${r.title} -> ${res.status}`);
    if (res.status === "complete") ok++;
    else if (res.status === "partial") partial++;
    else if (res.status === "skipped") skipped++;
    else failed++;
  }

  console.log(`Selesai: complete=${ok}, partial=${partial}, skipped=${skipped}, failed=${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});