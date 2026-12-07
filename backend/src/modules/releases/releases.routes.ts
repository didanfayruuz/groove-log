import { Router } from "express";
import { catalogLimiter } from "../../middleware/rate-limit";
import * as controller from "./releases.controller";

export const releasesRouter = Router();
releasesRouter.use(catalogLimiter);
releasesRouter.get("/:id", controller.detail);