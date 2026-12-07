import { resolveCookieOptions } from "../config/deploy.helpers";
import { env, isProd } from "../config/env";

export const AUTH_COOKIE = "token";

const resolved = resolveCookieOptions({
  isProd,
  sameSiteOverride: env.COOKIE_SAME_SITE,
});

export const authCookieOptions = resolved.authCookieOptions;
export const clearCookieOptions = resolved.clearCookieOptions;