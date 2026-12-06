import type { RequestHandler } from "express";
import { env } from "../config/env";
import { AppError } from "./error";

const allowedOrigin = env.CORS_ORIGIN.replace(/\/+$/, "");

// Semua respons admin tidak boleh disimpan di cache browser maupun proxy.
export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
};

// Tolak POST/PATCH bila header Origin dikirim oleh browser dan berbeda dari CORS_ORIGIN.
// Catatan: klien non-browser (Postman/curl) yang tidak mengirim header Origin tetap lolos.
export const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.headers.origin?.replace(/\/+$/, "");
  if (origin && origin !== allowedOrigin) {
    return next(
      new AppError(403, "Origin permintaan tidak diizinkan", "UNTRUSTED_ORIGIN")
    );
  }
  next();
};