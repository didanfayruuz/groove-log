import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { buildPoolConfig } from "../config/deploy.helpers";
import { env } from "../config/env";
import * as schema from "./schema";

export const pool = new Pool(buildPoolConfig(env.DATABASE_URL));

// Wajib untuk Neon Serverless: ketika compute Neon masuk sleep/idle dan memutus koneksi lama,
// tangani event error pada idle client agar tidak menjatuhkan proses Node.js.
pool.on("error", (err) => {
  console.error("[db:pool] Koneksi idle terputus (pool akan membuat koneksi baru):", err.message);
});

export const db = drizzle(pool, { schema });

export async function checkDbReady(timeoutMs = 3000): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      pool.query("SELECT 1"),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DB readiness timeout")), timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}