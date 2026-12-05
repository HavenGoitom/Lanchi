import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User } from "../models/User";
import { AppError } from "../utils/errors";

interface UserPayload {
  userId: string;
  tokenVersion: number;
}

export async function userAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "UNAUTHORIZED", "Missing token");
    }
    const token = header.slice(7);
    let payload: UserPayload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as UserPayload;
    } catch {
      throw new AppError(401, "UNAUTHORIZED", "Invalid token");
    }
    const user = await User.findById(payload.userId);
    if (!user) throw new AppError(401, "UNAUTHORIZED", "Invalid token");
    if (user.tokenVersion !== payload.tokenVersion) {
      throw new AppError(401, "UNAUTHORIZED", "Session expired");
    }
    req.user = { userId: String(user._id), tokenVersion: user.tokenVersion };
    req.userDoc = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function rejectIfBlocked(req: Request, _res: Response, next: NextFunction): void {
  if (req.userDoc?.isBlocked) {
    next(new AppError(403, "BLOCKED", "Account is blocked"));
    return;
  }
  next();
}

export function requireBlockedUser(req: Request, _res: Response, next: NextFunction): void {
  if (!req.userDoc?.isBlocked) {
    next(new AppError(403, "NOT_BLOCKED", "Only blocked users can request an unblock"));
    return;
  }
  next();
}

export function requireTelegramLinked(req: Request, _res: Response, next: NextFunction): void {
  if (!req.userDoc?.telegramChatId) {
    next(new AppError(403, "TELEGRAM_REQUIRED", "Link Telegram before using SOS"));
    return;
  }
  next();
}
