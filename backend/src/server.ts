import { app } from "./app";
import { env } from "./config/env";
import { pool } from "./db";

const HOST = "0.0.0.0";

const server = app.listen(env.PORT, HOST, () => {
  console.log(`[server] GrooveLog API berjalan di http://${HOST}:${env.PORT} (env=${env.NODE_ENV})`);
});

let isShuttingDown = false;

async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`[server] Menerima ${signal}, memulai graceful shutdown...`);

  // Pengaman batas waktu 10 detik bila ada koneksi menggantung
  const forceTimer = setTimeout(() => {
    console.error("[server] Melewati batas waktu shutdown 10 detik, keluar paksa.");
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  try {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await pool.end();
    console.log("[server] HTTP server dan pool PostgreSQL ditutup dengan bersih.");
    process.exit(0);
  } catch (err) {
    console.error("[server] Gagal menutup resource saat shutdown:", err);
    process.exit(1);
  }
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));