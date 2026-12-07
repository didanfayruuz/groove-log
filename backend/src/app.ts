import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { isOriginTrusted } from "./config/deploy.helpers";
import { allowedOrigins, trustProxyHops } from "./config/env";
import { checkDbReady } from "./db";
import { errorHandler, notFound } from "./middleware/error";
import { router } from "./routes";

export const app = express();

// Wajib dipasang SEBELUM rate limiter & router:
// angka hop eksplisit (mis. 1 di prod, 0 di dev), BUKAN `true` agar aman dari ERR_ERL_PERMISSIVE_TRUST_PROXY.
app.set("trust proxy", trustProxyHops);

app.use(helmet());
app.use(
  cors({
    origin(requestOrigin, callback) {
      // Request tanpa header Origin (healthcheck, curl, Postman, server-to-server proxy) diizinkan
      if (!requestOrigin) return callback(null, true);
      return callback(null, isOriginTrusted(requestOrigin, allowedOrigins));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Liveness probe ringan (dipakai healthcheck periodik Railway/Render/Docker agar Neon tetap bisa auto-sleep saat sepi)
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Readiness probe (memastikan koneksi ke PostgreSQL / Neon siap menerima query)
app.get("/api/health/ready", async (_req, res) => {
  const dbUp = await checkDbReady();
  res.status(dbUp ? 200 : 503).json({
    ok: dbUp,
    db: dbUp ? "up" : "down",
  });
});

app.use("/api", router);
app.use(notFound);
app.use(errorHandler);