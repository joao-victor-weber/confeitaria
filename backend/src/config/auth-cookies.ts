import type { CookieOptions, Response } from "express";

import { env } from "./env";
import { addDurationToDate } from "../utils/time";

export const authCookieNames = {
  accessToken: "amor_access_token",
  refreshToken: "amor_refresh_token",
} as const;

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/api",
};

export function setAuthCookies(
  response: Response,
  tokens: { accessToken: string; refreshToken: string; refreshTokenExpiresAt: Date },
): void {
  response.cookie(authCookieNames.accessToken, tokens.accessToken, {
    ...baseCookieOptions,
    maxAge: Math.max(addDurationToDate(env.JWT_EXPIRES_IN).getTime() - Date.now(), 0),
  });

  response.cookie(authCookieNames.refreshToken, tokens.refreshToken, {
    ...baseCookieOptions,
    maxAge: Math.max(tokens.refreshTokenExpiresAt.getTime() - Date.now(), 0),
  });
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie(authCookieNames.accessToken, baseCookieOptions);
  response.clearCookie(authCookieNames.refreshToken, baseCookieOptions);
}
