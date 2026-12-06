import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as service from "./reviews.service";
import {
  listQuerySchema, pageQuerySchema, usernameSchema, uuidSchema,
} from "./reviews.validators";

export const listForAlbum = asyncHandler(async (req, res) => {
  const albumId = uuidSchema.parse(req.params.albumId);
  const q = listQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.listAlbumReviews(albumId, q, req.user?.id);
  res.json({ data: items, meta });
});

export const mine = asyncHandler(async (req, res) => {
  const albumId = uuidSchema.parse(req.params.albumId);
  res.json({ data: await service.getMyReviewForAlbum(req.user!.id, albumId) });
});

export const create = asyncHandler(async (req, res) => {
  const albumId = uuidSchema.parse(req.params.albumId);
  const review = await service.createReview(req.user!.id, albumId, req.body);
  res.status(201).json({ data: review });
});

export const update = asyncHandler(async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  res.json({ data: await service.updateReview(req.user!.id, id, req.body) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = uuidSchema.parse(req.params.id);
  res.json({ data: await service.deleteReview(req.user!.id, id) });
});

export const listMine = asyncHandler(async (req, res) => {
  const q = pageQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.listMyReviews(req.user!.id, q);
  res.json({ data: items, meta });
});

export const listForUser = asyncHandler(async (req, res) => {
  const username = usernameSchema.parse(req.params.username);
  const q = listQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.listUserReviews(username, req.user, q);
  res.json({ data: items, meta });
});