import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth";
import { reviewWriteLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import * as controller from "./reviews.controller";
import { createReviewSchema, updateReviewSchema } from "./reviews.validators";

export const reviewsRouter = Router();

reviewsRouter.get("/albums/:albumId/reviews", optionalAuth, controller.listForAlbum);
reviewsRouter.get("/albums/:albumId/reviews/mine", requireAuth, controller.mine);
reviewsRouter.post(
  "/albums/:albumId/reviews",
  requireAuth,
  reviewWriteLimiter,
  validateBody(createReviewSchema),
  controller.create
);
reviewsRouter.patch(
  "/reviews/:id",
  requireAuth,
  reviewWriteLimiter,
  validateBody(updateReviewSchema),
  controller.update
);
reviewsRouter.delete("/reviews/:id", requireAuth, reviewWriteLimiter, controller.remove);

reviewsRouter.get("/me/reviews", requireAuth, controller.listMine);
reviewsRouter.get("/users/:username/reviews", optionalAuth, controller.listForUser);