import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as service from "./home.service";
import { homeQuerySchema } from "./home.validators";

export const getHome = asyncHandler(async (req, res) => {
  const q = homeQuerySchema.parse(cleanQuery(req.query));
  const result = await service.getHomeData(q, req.user?.id);

  // Respons personal (likedByMe) tidak boleh di-cache bersama. Tamu tetap dapat cache publik ringan.
  if (req.user) {
    res.setHeader("Cache-Control", "private, no-store");
  } else {
    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  }
  res.setHeader("Vary", "Cookie");
  // Catatan: getHomeData(q) sudah mengembalikan { data, meta }, jangan dibungkus { data: result } lagi
  res.json(result);
});