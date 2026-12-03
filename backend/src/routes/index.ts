import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { authRouter } from "../modules/auth/auth.routes";

export const router = Router();

router.use("/auth", authRouter);

// SEMENTARA, untuk tes requireRole. Hapus saat modul admin dibuat.
router.get("/admin/ping", requireAuth, requireRole("admin", "moderator"), (req, res) => {
  res.json({ data: { ok: true, role: req.user!.role } });
});