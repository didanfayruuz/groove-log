import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import { collectionQuerySchema } from "../library/library.validators";
import { usernameSchema, uuidSchema } from "../reviews/reviews.validators";
import * as avatarService from "./avatar.service";
import { etagMatches } from "./profile.logic";
import * as service from "./profile.service";
import { searchUsersQuerySchema } from "./profile.validators";

export const searchUsers = asyncHandler(async (req, res) => {
  const q = searchUsersQuerySchema.parse(cleanQuery(req.query));
  res.json({ data: await service.searchPublicUsers(q) });
});

// Username tidak valid (mis. "AB") => 422 VALIDATION_ERROR. Huruf besar otomatis dijadikan kecil.
export const getProfile = asyncHandler(async (req, res) => {
  const username = usernameSchema.parse(req.params.username);
  res.json({ data: await service.getProfile(username, req.user) });
});

export const getCollection = asyncHandler(async (req, res) => {
  const username = usernameSchema.parse(req.params.username);
  const q = collectionQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await service.getUserCollection(username, req.user, q);
  res.json({ data: items, meta });
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json({ data: await service.updateProfile(req.user!, req.body) });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  const result = await avatarService.saveAvatar(
    req.user!.id,
    req.headers["content-type"],
    req.body
  );
  res.json({ data: result });
});

export const removeAvatar = asyncHandler(async (req, res) => {
  res.json({ data: await avatarService.deleteAvatar(req.user!.id) });
});

export const serveAvatar = asyncHandler(async (req, res) => {
  const userId = uuidSchema.parse(req.params.userId);
  const avatar = await avatarService.getAvatarByUserId(userId);
  const etag = `"${avatar.sha256}"`;

  // Override Cross-Origin-Resource-Policy bawaan helmet() HANYA di route avatar,
  // supaya <img src="http://localhost:4000/api/avatars/..."> dari frontend (5173) tidak diblokir.
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "public, max-age=86400, must-revalidate");
  res.setHeader("ETag", etag);

  if (etagMatches(req.headers["if-none-match"], etag)) {
    res.status(304).end();
    return;
  }

  res.setHeader("Content-Type", avatar.mime);
  res.setHeader("Content-Length", String(avatar.sizeBytes));
  res.status(200).end(avatar.bytes);
});