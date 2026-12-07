import type { CookieOptions } from "express";
import type { PoolConfig } from "pg";

export type SameSiteMode = "lax" | "none" | "strict";

/**
 * Mem-parse daftar origin CORS (mendukung 1 origin atau beberapa origin dipisahkan koma).
 * - Menghapus spasi dan trailing slash `/` (mis. `https://app.vercel.app/` -> `https://app.vercel.app`)
 * - Menolak wildcard `*` karena aplikasi menggunakan `credentials: true`
 * - Di production, mewajibkan protokol `https://` dan menolak `localhost` / `127.0.0.1`
 */
export function parseAllowedOrigins(raw: string, isProd: boolean): string[] {
  const parts = raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error("CORS_ORIGIN wajib berisi minimal satu origin URL yang valid");
  }

  const normalized: string[] = [];

  for (const item of parts) {
    if (item === "*") {
      throw new Error("CORS_ORIGIN tidak boleh '*' karena autentikasi memakai cookie (credentials: true)");
    }

    let parsed: URL;
    try {
      parsed = new URL(item);
    } catch {
      throw new Error(`CORS_ORIGIN '${item}' bukan URL yang valid`);
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`CORS_ORIGIN '${item}' harus berprotokol http:// atau https://`);
    }

    if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
      throw new Error(
        `CORS_ORIGIN '${item}' hanya boleh berisi skema + host (+ port), tanpa path atau query`
      );
    }

    if (isProd) {
      if (parsed.protocol !== "https:") {
        throw new Error(
          `CORS_ORIGIN '${item}' wajib menggunakan https:// saat NODE_ENV=production`
        );
      }
      const host = parsed.hostname.toLowerCase();
      if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") {
        throw new Error(
          `CORS_ORIGIN '${item}' tidak boleh mengarah ke localhost saat NODE_ENV=production`
        );
      }
    }

    if (!normalized.includes(parsed.origin)) {
      normalized.push(parsed.origin);
    }
  }

  return normalized;
}

/**
 * Mengecek apakah header Origin dari request termasuk dalam daftar origin terpercaya.
 */
export function isOriginTrusted(
  requestOrigin: string | undefined,
  allowedOrigins: readonly string[]
): boolean {
  if (!requestOrigin) return false;
  const clean = requestOrigin.trim().replace(/\/+$/, "");
  return allowedOrigins.includes(clean);
}

/**
 * Menentukan angka hop `trust proxy` Express yang aman untuk `express-rate-limit`.
 * Menolak `"true"` (permissive trust proxy) dan angka negatif.
 */
export function parseTrustProxy(raw: string | undefined, isProd: boolean): number {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return isProd ? 1 : 0;
  }

  if (trimmed.toLowerCase() === "true") {
    throw new Error(
      "TRUST_PROXY tidak boleh bernilai 'true' (berbahaya untuk rate limiter). Gunakan jumlah hop angka bulat seperti '1' atau '0'."
    );
  }
  if (trimmed.toLowerCase() === "false") {
    return 0;
  }

  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`TRUST_PROXY '${trimmed}' tidak valid. Gunakan bilangan bulat >= 0 (misal 1).`);
  }

  const hops = Number(trimmed);
  if (!Number.isSafeInteger(hops) || hops < 0 || hops > 10) {
    throw new Error("TRUST_PROXY harus berada di antara 0 sampai 10");
  }

  return hops;
}

/**
 * Menyusun opsi cookie sesi (`authCookieOptions` & `clearCookieOptions`).
 * Default:
 * - development / test: `sameSite: "lax"`, `secure: false`
 * - production: `sameSite: sameSiteOverride ?? "none"`, `secure: true`
 *   (Set `COOKIE_SAME_SITE=lax` di produksi bila memakai Proxy `/api` di Vercel/Netlify!)
 */
export function resolveCookieOptions(args: {
  isProd: boolean;
  sameSiteOverride?: SameSiteMode;
  maxAgeMs?: number;
}): {
  authCookieOptions: CookieOptions;
  clearCookieOptions: CookieOptions;
} {
  const { isProd, sameSiteOverride, maxAgeMs = 7 * 24 * 60 * 60 * 1000 } = args;
  const secure = isProd;
  const sameSite: SameSiteMode = sameSiteOverride ?? (isProd ? "none" : "lax");

  if (sameSite === "none" && !secure) {
    throw new Error(
      "Konfigurasi cookie tidak valid: COOKIE_SAME_SITE='none' wajib berjalan pada HTTPS (NODE_ENV=production / secure=true)"
    );
  }

  const base: CookieOptions = {
    httpOnly: true,
    sameSite,
    secure,
    path: "/",
  };

  return {
    authCookieOptions: {
      ...base,
      maxAge: maxAgeMs,
    },
    clearCookieOptions: base,
  };
}

const LOCAL_DB_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "groovelog-db",
  "db",
  "postgres",
  "host.docker.internal",
]);

/**
 * Menyusun konfigurasi `pg.Pool` yang kompatibel untuk Postgres Docker lokal maupun Neon Serverless:
 * - Untuk Neon / host remote / `sslmode=require`: mengaktifkan TLS (`ssl: { rejectUnauthorized: true }`)
 *   dan membersihkan parameter `channel_binding` dari query URL agar kompatibel di semua driver `pg` / OpenSSL Alpine.
 * - Mengatur `idleTimeoutMillis: 20_000` agar koneksi idle ditutup rapi sebelum diputus sepihak saat Neon auto-suspend.
 */
export function buildPoolConfig(databaseUrl: string): PoolConfig {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL bukan format URL PostgreSQL yang valid");
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();
  const sslParam = parsed.searchParams.get("ssl")?.toLowerCase();
  const isLocalHost = LOCAL_DB_HOSTS.has(host);

  const wantsSsl =
    sslMode === "require" ||
    sslMode === "verify-full" ||
    sslMode === "verify-ca" ||
    sslParam === "true" ||
    (!isLocalHost && sslMode !== "disable");

  // Salin URL dan buang parameter yang sering memicu konflik parsing di pg-connection-string terbaru
  // karena pengaturan SSL kita serahkan secara eksplisit ke properti `ssl` pada PoolConfig.
  const cleanUrl = new URL(parsed.toString());
  cleanUrl.searchParams.delete("channel_binding");
  if (wantsSsl) {
    cleanUrl.searchParams.delete("sslmode");
    cleanUrl.searchParams.delete("ssl");
  }

  return {
    connectionString: cleanUrl.toString(),
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ...(wantsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}