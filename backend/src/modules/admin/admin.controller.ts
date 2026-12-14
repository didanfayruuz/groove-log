import { eq } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as catalogService from "./admin.catalog.service";
import * as logsService from "./admin.logs.service";
import { buildPermissions } from "./admin.policy";
import * as reportsService from "./admin.reports.service";
import * as reviewsService from "./admin.reviews.service";
import * as usersService from "./admin.users.service";
import {
  adminAlbumsQuerySchema,
  adminLogsQuerySchema,
  adminOptionSearchSchema,
  adminReportsQuerySchema,
  adminReviewsQuerySchema,
  adminUsersQuerySchema,
  changeUserRoleSchema,
  changeUserStatusSchema,
  createAdminAlbumSchema,
  deleteAdminAlbumSchema,
  moderateReviewSchema,
  resolveAdminReportSchema,
  updateAdminAlbumSchema,
  uuidParamSchema,
} from "./admin.validators";

export const me = asyncHandler(async (req, res) => {
  const actor = req.user!;
  const [profile] = await db
    .select({ displayName: users.displayName, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1);

  res.json({
    data: {
      user: {
        id: actor.id,
        username: actor.username,
        displayName: profile?.displayName ?? null,
        avatarUrl: profile?.avatarUrl ?? null,
        role: actor.role,
      },
      permissions: buildPermissions(actor.role),
    },
  });
});

export const stats = asyncHandler(async (_req, res) => {
  res.json({ data: await logsService.getAdminStats() });
});

export const listUsers = asyncHandler(async (req, res) => {
  const q = adminUsersQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await usersService.listAdminUsers(req.user!, q);
  res.json({ data: items, meta });
});

export const getUser = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  res.json({ data: await usersService.getAdminUserDetail(req.user!, id) });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = changeUserStatusSchema.parse(req.body);
  res.json({ data: await usersService.changeUserStatus(req.user!, id, body) });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = changeUserRoleSchema.parse(req.body);
  res.json({ data: await usersService.changeUserRole(req.user!, id, body) });
});

export const listReviews = asyncHandler(async (req, res) => {
  const q = adminReviewsQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await reviewsService.listModerationReviews(q);
  res.json({ data: items, meta });
});

export const getReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  res.json({ data: await reviewsService.getModerationReviewDetail(id) });
});

export const hideReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const { reason } = moderateReviewSchema.parse(req.body);
  res.json({ data: await reviewsService.hideReview(req.user!, id, reason) });
});

export const restoreReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const { reason } = moderateReviewSchema.parse(req.body);
  res.json({ data: await reviewsService.restoreReview(req.user!, id, reason) });
});

export const listReports = asyncHandler(async (req, res) => {
  const q = adminReportsQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await reportsService.listAdminReports(q);
  res.json({ data: items, meta });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = resolveAdminReportSchema.parse(req.body);
  res.json({ data: await reportsService.resolveAdminReport(req.user!, id, body) });
});

export const listArtists = asyncHandler(async (req, res) => {
  const q = adminOptionSearchSchema.parse(cleanQuery(req.query));
  res.json({ data: await catalogService.listAdminArtists(q) });
});

export const listGenres = asyncHandler(async (req, res) => {
  const q = adminOptionSearchSchema.parse(cleanQuery(req.query));
  res.json({ data: await catalogService.listAdminGenres(q) });
});

export const listAlbums = asyncHandler(async (req, res) => {
  const q = adminAlbumsQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await catalogService.listAdminAlbums(q);
  res.json({ data: items, meta });
});

export const getAlbum = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  res.json({ data: await catalogService.getAdminAlbumDetail(id) });
});

export const createAlbum = asyncHandler(async (req, res) => {
  const body = createAdminAlbumSchema.parse(req.body);
  const created = await catalogService.createAdminAlbum(req.user!, body);
  res.status(201).json({ data: created });
});

export const updateAlbum = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = updateAdminAlbumSchema.parse(req.body);
  res.json({ data: await catalogService.updateAdminAlbum(req.user!, id, body) });
});

export const deleteAlbum = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = deleteAdminAlbumSchema.parse(req.body);
  res.json({ data: await catalogService.deleteAdminAlbum(req.user!, id, body) });
});

export const listLogs = asyncHandler(async (req, res) => {
  const q = adminLogsQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await logsService.listModerationLogs(q);
  res.json({ data: items, meta });
});