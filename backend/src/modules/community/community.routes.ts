import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth";
import {
  catalogLimiter,
  communityWriteLimiter,
  reportLimiter,
} from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import * as c from "./community.controller";
import { createCommentSchema, createReportSchema } from "./community.validators";

export const communityRouter = Router();

// A. Follows
communityRouter.post(
  "/users/:username/follow",
  requireAuth,
  communityWriteLimiter,
  c.follow
);
communityRouter.delete(
  "/users/:username/follow",
  requireAuth,
  communityWriteLimiter,
  c.unfollow
);
communityRouter.get(
  "/users/:username/followers",
  catalogLimiter,
  optionalAuth,
  c.followers
);
communityRouter.get(
  "/users/:username/following",
  catalogLimiter,
  optionalAuth,
  c.following
);

// B. Review Likes
communityRouter.post(
  "/reviews/:id/like",
  requireAuth,
  communityWriteLimiter,
  c.likeReview
);
communityRouter.delete(
  "/reviews/:id/like",
  requireAuth,
  communityWriteLimiter,
  c.unlikeReview
);

// C. Comments
communityRouter.get(
  "/reviews/:id/comments",
  catalogLimiter,
  optionalAuth,
  c.listComments
);
communityRouter.post(
  "/reviews/:id/comments",
  requireAuth,
  communityWriteLimiter,
  validateBody(createCommentSchema),
  c.createComment
);
communityRouter.delete(
  "/comments/:id",
  requireAuth,
  communityWriteLimiter,
  c.deleteComment
);

// D. Report Review
communityRouter.post(
  "/reviews/:id/report",
  requireAuth,
  reportLimiter,
  validateBody(createReportSchema),
  c.reportReview
);

// E & F. Activity Feed & Top Curators
communityRouter.get("/community/feed", catalogLimiter, optionalAuth, c.feed);
communityRouter.get(
  "/community/top-curators",
  catalogLimiter,
  optionalAuth,
  c.topCurators
);