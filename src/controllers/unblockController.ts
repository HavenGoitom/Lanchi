import type { Request, Response } from "express";
import { z } from "zod";
import { UnblockRequest } from "../models/UnblockRequest";
import { AppError, asyncHandler } from "../utils/errors";

export const unblockSchema = z.object({
  message: z.string().min(1).max(2000),
});

export const createUnblock = asyncHandler(async (req: Request, res: Response) => {
  const { message } = unblockSchema.parse(req.body);
  const existing = await UnblockRequest.findOne({
    userId: req.user!.userId,
    status: "pending",
  });
  if (existing) throw new AppError(409, "PENDING_REQUEST", "A request is already pending");
  const row = await UnblockRequest.create({ userId: req.user!.userId, message });
  res.status(201).json({
    id: String(row._id),
    status: row.status,
    message: row.message,
  });
});
