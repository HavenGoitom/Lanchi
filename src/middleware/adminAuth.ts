import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { Admin } from "../models/Admin";
import { AppError } from "../utils/errors";

export async function adminAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "UNAUTHORIZED", "Missing token");
    }
    let payload: { adminId: string };
    try {
      payload = jwt.verify(header.slice(7), env.ADMIN_JWT_SECRET) as { adminId: string };
    } catch {
      throw new AppError(401, "UNAUTHORIZED", "Invalid token");
    }
    const admin = await Admin.findById(payload.adminId);
    if (!admin) throw new AppError(401, "UNAUTHORIZED", "Invalid token");
    req.adminId = String(admin._id);
    next();
  } catch (err) {
    next(err);
  }
}
