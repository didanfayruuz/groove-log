import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as service from "./library.service";
import {
  collectionQuerySchema, idSchema, wishlistQuerySchema,
} from "./library.validators";

export const listCollection = asyncHandler(async (req, res) => {
  const q = collectionQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.listCollection(req.user!.id, q);
  res.json({ data: items, meta });
});

export const addCollection = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.addToCollection(req.user!.id, req.body) });
});

export const updateCollection = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);
  res.json({ data: await service.updateCollection(req.user!.id, id, req.body) });
});

export const removeCollection = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);
  res.json({ data: await service.removeFromCollection(req.user!.id, id) });
});

export const listWishlist = asyncHandler(async (req, res) => {
  const q = wishlistQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.listWishlist(req.user!.id, q);
  res.json({ data: items, meta });
});

export const addWishlist = asyncHandler(async (req, res) => {
  const { item, created } = await service.addToWishlist(req.user!.id, req.body.albumId);
  res.status(created ? 201 : 200).json({ data: item });
});

export const removeWishlist = asyncHandler(async (req, res) => {
  const id = idSchema.parse(req.params.id);
  res.json({ data: await service.removeFromWishlist(req.user!.id, id) });
});

export const albumStatus = asyncHandler(async (req, res) => {
  const albumId = idSchema.parse(req.params.albumId);
  res.json({ data: await service.getAlbumLibraryStatus(req.user!.id, albumId) });
});