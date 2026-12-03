import { Router } from "express";
import { catalogLimiter } from "../../middleware/rate-limit";
import * as controller from "./albums.controller";

export const albumsRouter = Router();
albumsRouter.use(catalogLimiter);
albumsRouter.get("/", controller.list);
albumsRouter.get("/:id", controller.detail);

export const genresRouter = Router();
genresRouter.get("/", controller.genreList);