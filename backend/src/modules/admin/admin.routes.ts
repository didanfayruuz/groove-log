import { Router } from "express";
import { noStore, requireTrustedOrigin } from "../../middleware/admin-security";
import { requireAuth, requireRole } from "../../middleware/auth";
import { adminWriteLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import * as c from "./admin.controller";
import {
  changeUserRoleSchema,
  changeUserStatusSchema,
  createAdminAlbumSchema,
  deleteAdminAlbumSchema,
  moderateReviewSchema,
  resolveAdminReportSchema,
  updateAdminAlbumSchema,
} from "./admin.validators";

export const adminRouter = Router();

// Wajib autentikasi + role admin + larang cache di semua rute admin
adminRouter.use(requireAuth, requireRole("admin"), noStore);

const writeGuards = [requireTrustedOrigin, adminWriteLimiter] as const;

// Sesi & Dashboard
adminRouter.get("/me", c.me);
adminRouter.get("/stats", c.stats);

// Users
adminRouter.get("/users", c.listUsers);
adminRouter.get("/users/:id", c.getUser);
adminRouter.patch(
  "/users/:id/status",
  ...writeGuards,
  validateBody(changeUserStatusSchema),
  c.updateUserStatus
);
adminRouter.patch(
  "/users/:id/role",
  ...writeGuards,
  validateBody(changeUserRoleSchema),
  c.updateUserRole
);

// Reviews Moderation
adminRouter.get("/reviews", c.listReviews);
adminRouter.get("/reviews/:id", c.getReview);
adminRouter.patch(
  "/reviews/:id/hide",
  ...writeGuards,
  validateBody(moderateReviewSchema),
  c.hideReview
);
adminRouter.patch(
  "/reviews/:id/restore",
  ...writeGuards,
  validateBody(moderateReviewSchema),
  c.restoreReview
);

// Review Reports Queue
adminRouter.get("/reports", c.listReports);
adminRouter.patch(
  "/reports/:id/resolve",
  ...writeGuards,
  validateBody(resolveAdminReportSchema),
  c.resolveReport
);

// Catalog Management & Autocomplete Options
adminRouter.get("/artists", c.listArtists);
adminRouter.get("/genres", c.listGenres);
adminRouter.get("/albums", c.listAlbums);
adminRouter.get("/albums/:id", c.getAlbum);
adminRouter.post(
  "/albums",
  ...writeGuards,
  validateBody(createAdminAlbumSchema),
  c.createAlbum
);
adminRouter.patch(
  "/albums/:id",
  ...writeGuards,
  validateBody(updateAdminAlbumSchema),
  c.updateAlbum
);
adminRouter.delete(
  "/albums/:id",
  ...writeGuards,
  validateBody(deleteAdminAlbumSchema),
  c.deleteAlbum
);

// Audit Logs (read-only)
adminRouter.get("/logs", c.listLogs);