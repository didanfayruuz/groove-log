import { Router } from "express";
import { catalogLimiter } from "../../middleware/rate-limit";
import { optionalAuth } from "../../middleware/auth";
import * as controller from "./home.controller";

export const homeRouter = Router();

// Endpoint publik tanpa requireAuth sesuai PRD (pengunjung wajib bisa membuka Landing Page tanpa login).
// optionalAuth dipakai agar recentReviews bisa menghitung likedByMe saat user login.
homeRouter.use(catalogLimiter);
homeRouter.get("/", optionalAuth, controller.getHome);