import type { RequestHandler } from "express";
import { isOriginTrusted } from "../config/deploy.helpers";
import { allowedOrigins } from "../config/env";
import { AppError } from "./error";

// Semua respons admin tidak boleh disimpan di cache browser maupun proxy.
export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
};

// Tolak POST/PATCH bila header Origin dikirim oleh browser dan tidak termasuk dalam allowedOrigins.
// Catatan: klien non-browser (Postman/curl) yang tidak mengirim header Origin tetap lolos.
export const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.headers.origin;
  if (origin && !isOriginTrusted(origin, allowedOrigins)) {
    return next(
      new AppError(403, "Origin permintaan tidak diizinkan", "UNTRUSTED_ORIGIN")
    );
  }
  next();
};