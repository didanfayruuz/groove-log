import { eq } from "drizzle-orm";
import { db } from "../../db";
import { externalApiCache } from "../../db/schema";

// Cache di tabel external_api_cache. `fresh=false` berarti sudah kedaluwarsa tetapi
// masih bisa dipakai sebagai STALE_CACHE ketika provider sedang gangguan.
export async function readCache<T>(key: string): Promise<{ payload: T; fresh: boolean } | null> {
  const [row] = await db
    .select({ payload: externalApiCache.payload, expiresAt: externalApiCache.expiresAt })
    .from(externalApiCache)
    .where(eq(externalApiCache.key, key))
    .limit(1);
  if (!row) return null;
  return { payload: row.payload as T, fresh: row.expiresAt.getTime() > Date.now() };
}

export async function writeCache(key: string, payload: unknown, ttlMs: number) {
  const expiresAt = new Date(Date.now() + ttlMs);
  await db
    .insert(externalApiCache)
    .values({ key, payload, expiresAt })
    .onConflictDoUpdate({ target: externalApiCache.key, set: { payload, expiresAt } });
}