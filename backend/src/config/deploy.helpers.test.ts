import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildPoolConfig,
  isOriginTrusted,
  parseAllowedOrigins,
  parseTrustProxy,
  resolveCookieOptions,
} from "./deploy.helpers";

test("parseAllowedOrigins & isOriginTrusted: normalisasi trailing slash, multi-origin, dan aturan HTTPS produksi", () => {
  const devOrigins = parseAllowedOrigins(
    " http://localhost:5173/ , http://127.0.0.1:4173/// ",
    false
  );
  assert.deepEqual(devOrigins, ["http://localhost:5173", "http://127.0.0.1:4173"]);
  assert.equal(isOriginTrusted("http://localhost:5173/", devOrigins), true);
  assert.equal(isOriginTrusted("https://evil.example", devOrigins), false);
  assert.equal(isOriginTrusted(undefined, devOrigins), false);

  const prodOrigins = parseAllowedOrigins(
    "https://groovelog.vercel.app/, https://groovelog.netlify.app",
    true
  );
  assert.deepEqual(prodOrigins, [
    "https://groovelog.vercel.app",
    "https://groovelog.netlify.app",
  ]);

  // Wildcard '*' selalu ditolak
  assert.throws(() => parseAllowedOrigins("*", false), /tidak boleh '\*'/);

  // Di production: http:// dan localhost wajib ditolak
  assert.throws(() => parseAllowedOrigins("http://groovelog.vercel.app", true), /https:\/\//);
  assert.throws(() => parseAllowedOrigins("https://localhost:5173", true), /localhost/);
  assert.throws(() => parseAllowedOrigins("https://groovelog.vercel.app/path", true), /tanpa path/);
});

test("parseTrustProxy: default aman per environment dan menolak 'true' maupun negatif", () => {
  assert.equal(parseTrustProxy(undefined, false), 0);
  assert.equal(parseTrustProxy(undefined, true), 1);
  assert.equal(parseTrustProxy("", true), 1);
  assert.equal(parseTrustProxy("2", true), 2);
  assert.equal(parseTrustProxy("false", true), 0);

  assert.throws(() => parseTrustProxy("true", true), /tidak boleh bernilai 'true'/);
  assert.throws(() => parseTrustProxy("-1", true));
  assert.throws(() => parseTrustProxy("abc", false));
});

test("resolveCookieOptions: pasangan auth & clear konsisten, menolak SameSite=none tanpa secure", () => {
  const devDefault = resolveCookieOptions({ isProd: false });
  assert.equal(devDefault.authCookieOptions.sameSite, "lax");
  assert.equal(devDefault.authCookieOptions.secure, false);
  assert.equal(devDefault.authCookieOptions.httpOnly, true);
  assert.equal(devDefault.clearCookieOptions.sameSite, "lax");

  const prodCrossOrigin = resolveCookieOptions({ isProd: true });
  assert.equal(prodCrossOrigin.authCookieOptions.sameSite, "none");
  assert.equal(prodCrossOrigin.authCookieOptions.secure, true);
  assert.equal(prodCrossOrigin.clearCookieOptions.sameSite, "none");
  assert.equal(prodCrossOrigin.clearCookieOptions.secure, true);

  // Mode Proxy /api di Vercel/Netlify: production + COOKIE_SAME_SITE=lax
  const prodProxied = resolveCookieOptions({ isProd: true, sameSiteOverride: "lax" });
  assert.equal(prodProxied.authCookieOptions.sameSite, "lax");
  assert.equal(prodProxied.authCookieOptions.secure, true);

  // Kombinasi ilegal di dev: sameSite="none" + secure=false -> wajib throw
  assert.throws(() => resolveCookieOptions({ isProd: false, sameSiteOverride: "none" }), /HTTPS/);
});

test("buildPoolConfig: tanpa SSL di localhost/Docker lokal, TLS aktif & bersih dari channel_binding di Neon", () => {
  const localCfg = buildPoolConfig(
    "postgresql://groovelog:groovelog_dev@localhost:5432/groovelog"
  );
  assert.equal(localCfg.ssl, undefined);
  assert.equal(localCfg.max, 10);

  const dockerInternalCfg = buildPoolConfig(
    "postgresql://groovelog:groovelog_dev@host.docker.internal:5432/groovelog"
  );
  assert.equal(dockerInternalCfg.ssl, undefined);

  const neonCfg = buildPoolConfig(
    "postgresql://neondb_owner:secret@ep-cool-sound-12345-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
  );
  assert.deepEqual(neonCfg.ssl, { rejectUnauthorized: true });
  assert.ok(!neonCfg.connectionString?.includes("channel_binding"));
  assert.equal(neonCfg.idleTimeoutMillis, 20_000);
  assert.equal(neonCfg.connectionTimeoutMillis, 10_000);
});