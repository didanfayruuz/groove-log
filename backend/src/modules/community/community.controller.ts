import { asyncHandler } from "../../lib/async-handler";
import { cleanQuery } from "../../lib/query";
import * as commentsService from "./comments.service";
import {
  communityFeedQuerySchema,
  createCommentSchema,
  createReportSchema,
  offsetPageQuerySchema,
  topCuratorsQuerySchema,
  usernameParamSchema,
  uuidParamSchema,
} from "./community.validators";
import * as feedService from "./feed.service";
import * as followsService from "./follows.service";
import * as likesService from "./likes.service";
import * as reportsService from "./reports.service";

// ---------- Follows ----------
export const follow = asyncHandler(async (req, res) => {
  const username = usernameParamSchema.parse(req.params.username);
  const { created, data } = await followsService.followUser(req.user!, username);
  res.status(created ? 201 : 200).json({ data });
});

export const unfollow = asyncHandler(async (req, res) => {
  const username = usernameParamSchema.parse(req.params.username);
  res.json({ data: await followsService.unfollowUser(req.user!, username) });
});

export const followers = asyncHandler(async (req, res) => {
  const username = usernameParamSchema.parse(req.params.username);
  const q = offsetPageQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await followsService.listFollowers(username, req.user, q);
  res.json({ data: items, meta });
});

export const following = asyncHandler(async (req, res) => {
  const username = usernameParamSchema.parse(req.params.username);
  const q = offsetPageQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await followsService.listFollowing(username, req.user, q);
  res.json({ data: items, meta });
});

// ---------- Review Likes ----------
export const likeReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const { created, data } = await likesService.likeReview(req.user!.id, id);
  res.status(created ? 201 : 200).json({ data });
});

export const unlikeReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  res.json({ data: await likesService.unlikeReview(req.user!.id, id) });
});

// ---------- Comments ----------
export const listComments = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const q = offsetPageQuerySchema.parse(cleanQuery(req.query));
  const { items, meta } = await commentsService.listReviewComments(id, q);
  res.json({ data: items, meta });
});

export const createComment = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = createCommentSchema.parse(req.body);
  const created = await commentsService.createReviewComment(req.user!, id, body);
  res.status(201).json({ data: created });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  res.json({ data: await commentsService.deleteReviewComment(req.user!, id) });
});

// ---------- Report Review ----------
export const reportReview = asyncHandler(async (req, res) => {
  const id = uuidParamSchema.parse(req.params.id);
  const body = createReportSchema.parse(req.body);
  const created = await reportsService.createReviewReport(req.user!, id, body);
  res.status(201).json({ data: created });
});

// ---------- Activity Feed & Top Curators ----------
export const feed = asyncHandler(async (req, res) => {
  const q = communityFeedQuerySchema.parse(cleanQuery(req.query));
  const result = await feedService.getCommunityFeed(req.user, q);
  res.json(result);
});

export const topCurators = asyncHandler(async (req, res) => {
  const q = topCuratorsQuerySchema.parse(cleanQuery(req.query));
  res.json({ data: await feedService.getTopCurators(req.user, q) });
});