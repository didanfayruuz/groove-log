import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { libraryWriteLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import * as c from "./library.controller";
import {
  addCollectionSchema, addWishlistSchema, updateCollectionSchema,
} from "./library.validators";

export const libraryRouter = Router();

libraryRouter.get("/me/collection", requireAuth, c.listCollection);
libraryRouter.post("/me/collection", requireAuth, libraryWriteLimiter, validateBody(addCollectionSchema), c.addCollection);
libraryRouter.patch("/me/collection/:id", requireAuth, libraryWriteLimiter, validateBody(updateCollectionSchema), c.updateCollection);
libraryRouter.delete("/me/collection/:id", requireAuth, libraryWriteLimiter, c.removeCollection);

libraryRouter.get("/me/wishlist", requireAuth, c.listWishlist);
libraryRouter.post("/me/wishlist", requireAuth, libraryWriteLimiter, validateBody(addWishlistSchema), c.addWishlist);
libraryRouter.delete("/me/wishlist/:id", requireAuth, libraryWriteLimiter, c.removeWishlist);

libraryRouter.get("/albums/:albumId/my-library", requireAuth, c.albumStatus);