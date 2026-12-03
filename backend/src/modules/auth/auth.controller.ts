import { asyncHandler } from "../../lib/async-handler";
import { AUTH_COOKIE, authCookieOptions, clearCookieOptions } from "../../lib/cookie";
import { signToken } from "../../lib/jwt";
import { AppError } from "../../middleware/error";
import * as authService from "./auth.service";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  res.cookie(AUTH_COOKIE, signToken(user.id), authCookieOptions);
  res.status(201).json({ data: { user } });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.body);
  res.cookie(AUTH_COOKIE, signToken(user.id), authCookieOptions);
  res.json({ data: { user } });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE, clearCookieOptions);
  res.json({ data: { loggedOut: true } });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getPublicUserById(req.user!.id);
  if (!user) throw new AppError(401, "Silakan login terlebih dahulu", "UNAUTHENTICATED");
  res.json({ data: { user } });
});