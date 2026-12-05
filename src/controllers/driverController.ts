import type { Request, Response } from "express";
import { z } from "zod";
import { DriverReport } from "../models/DriverReport";
import { getSettings } from "../services/settingsService";
import { AppError, asyncHandler } from "../utils/errors";
import { normalizePlate } from "../utils/plate";

export const createDriverSchema = z.object({
  platform: z.enum(["ride", "yango", "feres", "other"]),
  plateNumber: z.string().min(2).max(32),
  driverName: z.string().min(1).max(120),
  description: z.string().min(1).max(4000),
});

export const createDriverReport = asyncHandler(async (req: Request, res: Response) => {
  const body = createDriverSchema.parse(req.body);
  const settings = await getSettings();
  const plateNumber = normalizePlate(body.plateNumber);
  const status = settings.driverReportsAutoPublish ? "approved" : "pending";
  const row = await DriverReport.create({
    userId: req.user!.userId,
    platform: body.platform,
    plateNumber,
    driverName: body.driverName.trim(),
    description: body.description.trim(),
    status,
  });
  res.status(201).json({
    id: String(row._id),
    platform: row.platform,
    plateNumber: row.plateNumber,
    driverName: row.driverName,
    description: row.description,
    status: row.status,
  });
});

export const searchDriverReports = asyncHandler(async (req: Request, res: Response) => {
  const plateRaw = typeof req.query.plate === "string" ? req.query.plate : "";
  if (!plateRaw) throw new AppError(400, "PLATE_REQUIRED", "Query plate is required");
  const plateNumber = normalizePlate(plateRaw);
  const rows = await DriverReport.find({ plateNumber, status: "approved" }).sort({ createdAt: -1 });
  res.json({
    reports: rows.map((r) => ({
      id: String(r._id),
      platform: r.platform,
      plateNumber: r.plateNumber,
      driverName: r.driverName,
      description: r.description,
      createdAt: r.createdAt,
    })),
  });
});
