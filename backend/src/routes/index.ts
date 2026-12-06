import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { authRouter } from "../modules/auth/auth.routes";
import { albumsRouter, genresRouter } from "../modules/albums/albums.routes";
import { releasesRouter } from "../modules/releases/releases.routes";
import { reviewsRouter } from "../modules/reviews/reviews.routes";
import { libraryRouter } from "../modules/library/library.routes";
import { profileRouter } from "../modules/profile/profile.routes";

export const router = Router();

router.use("/auth", authRouter);
router.use("/albums", albumsRouter);
router.use("/releases", releasesRouter);
router.use("/genres", genresRouter);
router.use(reviewsRouter);
router.use(libraryRouter);
router.use(profileRouter);

// SEMENTARA, untuk tes requireRole. Hapus saat modul admin dibuat.
router.get("/admin/ping", requireAuth, requireRole("admin", "moderator"), (req, res) => {
  res.json({ data: { ok: true, role: req.user!.role } });
});