import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as service from "./home.service";
import { homeQuerySchema } from "./home.validators";

export const getHome = asyncHandler(async (req, res) => {
  const q = homeQuerySchema.parse(cleanQuery(req.query));
  const result = await service.getHomeData(q);

  // Cache publik ringan 30 detik (+ stale-while-revalidate 60 detik) untuk Landing Page
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  // Catatan: getHomeData(q) sudah mengembalikan { data, meta }, jangan dibungkus { data: result } lagi
  res.json(result);
});