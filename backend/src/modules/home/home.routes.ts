import { Router } from "express";
import { catalogLimiter } from "../../middleware/rate-limit";
import * as controller from "./home.controller";

export const homeRouter = Router();

// Endpoint publik tanpa requireAuth sesuai PRD (pengunjung wajib bisa membuka Landing Page tanpa login)
homeRouter.use(catalogLimiter);
homeRouter.get("/", controller.getHome);