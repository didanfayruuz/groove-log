import { asyncHandler } from "../../lib/async-handler";
import * as service from "./albums.service";
import { idParamSchema, listQuerySchema } from "./albums.validators";

export const list = asyncHandler(async (req, res) => {
  // buang parameter kosong (?q=&year=) supaya tidak gagal validasi
  const cleaned = Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== ""));
  const input = listQuerySchema.parse(cleaned);
  const { items, meta } = await service.listAlbums(input);
  res.json({ data: items, meta });
});

export const detail = asyncHandler(async (req, res) => {
  const id = idParamSchema.parse(req.params.id);
  res.json({ data: await service.getAlbumDetail(id) });
});

export const genreList = asyncHandler(async (_req, res) => {
  res.json({ data: await service.listGenres() });
});