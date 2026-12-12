import express, { Router, type RequestHandler } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth";
import {
  avatarUploadLimiter,
  catalogLimiter,
  profileWriteLimiter,
} from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import { parseDeclaredMime } from "./avatar.service";
import * as controller from "./profile.controller";
import { updateProfileSchema } from "./profile.validators";

export const profileRouter = Router();

// Cek Content-Type sebelum express.raw membaca stream supaya format terlarang
// (mis. image/gif, image/svg+xml, text/plain) langsung ditolak 415.
const requireImageMime: RequestHandler = (req, _res, next) => {
  parseDeclaredMime(req.headers["content-type"]);
  next();
};

const rawAvatarParser = express.raw({
  type: ["image/jpeg", "image/png"],
  limit: "2mb",
});

// WAJIB sebelum /users/:username agar "search" tidak tertangkap sebagai parameter :username
profileRouter.get("/users/search", catalogLimiter, optionalAuth, controller.searchUsers);
profileRouter.get("/users/:username", optionalAuth, controller.getProfile);
profileRouter.get("/users/:username/collection", optionalAuth, controller.getCollection);

profileRouter.patch(
  "/me/profile",
  requireAuth,
  profileWriteLimiter,
  validateBody(updateProfileSchema),
  controller.updateProfile
);

profileRouter.put(
  "/me/avatar",
  requireAuth,
  avatarUploadLimiter,
  requireImageMime,
  rawAvatarParser,
  controller.uploadAvatar
);

profileRouter.delete(
  "/me/avatar",
  requireAuth,
  profileWriteLimiter,
  controller.removeAvatar
);

profileRouter.get("/avatars/:userId", catalogLimiter, controller.serveAvatar);