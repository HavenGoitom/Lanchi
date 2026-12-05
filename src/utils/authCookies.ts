import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env";

/** Refresh cookie lives only on the auth routes so it is never sent to other APIs. */
const COOKIE_PATH = "/api/auth";

function cookieOptions(): CookieOptions {
  const secure = env.COOKIE_SECURE
    ? env.COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: env.COOKIE_SAMESITE,
    path: COOKIE_PATH,
    maxAge: Number(env.REFRESH_TOKEN_TTL_DAYS) * 24 * 60 * 60 * 1000,
  };
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(env.AUTH_COOKIE_NAME, token, cookieOptions());
}

export function clearRefreshCookie(res: Response): void {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  res.clearCookie(env.AUTH_COOKIE_NAME, options);
}

export function readRefreshCookie(req: Request): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === env.AUTH_COOKIE_NAME) {
      return decodeURIComponent(value.join("="));
    }
  }
  return null;
}
