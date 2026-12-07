import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes";
import { albumsRouter, genresRouter } from "../modules/albums/albums.routes";
import { releasesRouter } from "../modules/releases/releases.routes";
import { reviewsRouter } from "../modules/reviews/reviews.routes";
import { libraryRouter } from "../modules/library/library.routes";
import { profileRouter } from "../modules/profile/profile.routes";
import { adminRouter } from "../modules/admin/admin.routes";
import { homeRouter } from "../modules/home/home.routes";
import { communityRouter } from "../modules/community/community.routes";

export const router = Router();

router.use("/auth", authRouter);
router.use("/albums", albumsRouter);
router.use("/releases", releasesRouter);
router.use("/genres", genresRouter);
router.use(reviewsRouter);
router.use(libraryRouter);
router.use(profileRouter);
router.use(communityRouter);
router.use("/admin", adminRouter);
router.use("/home", homeRouter);