import type { Request, Response } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { TrustedContact } from "../models/TrustedContact";
import { asyncHandler, AppError } from "../utils/errors";
import { publicUser } from "../utils/publicUser";

export const userSettingsSchema = z.object({
  evidenceSaveMode: z.enum(["automatic", "manual"]).optional(),
  sosDefaultMode: z.enum(["automatic", "manual"]).optional(),
  autoSendPolice: z.boolean().optional(),
  autoSendTraffic: z.boolean().optional(),
  autoSendContactIds: z.array(z.string()).optional(),
});

export const getUserSettings = asyncHandler(async (req: Request, res: Response) => {
  const u = req.userDoc!;
  res.json({
    evidenceSaveMode: u.evidenceSaveMode,
    sosDefaultMode: u.sosDefaultMode,
    autoSendPolice: u.autoSendPolice,
    autoSendTraffic: u.autoSendTraffic,
    autoSendContactIds: u.autoSendContactIds.map(String),
  });
});

export const putUserSettings = asyncHandler(async (req: Request, res: Response) => {
  const body = userSettingsSchema.parse(req.body);
  const user = req.userDoc!;
  if (body.evidenceSaveMode) user.evidenceSaveMode = body.evidenceSaveMode;
  if (body.sosDefaultMode) user.sosDefaultMode = body.sosDefaultMode;
  if (typeof body.autoSendPolice === "boolean") user.autoSendPolice = body.autoSendPolice;
  if (typeof body.autoSendTraffic === "boolean") user.autoSendTraffic = body.autoSendTraffic;
  if (body.autoSendContactIds) {
    const ids = body.autoSendContactIds;
    const count = await TrustedContact.countDocuments({
      userId: user._id,
      _id: { $in: ids },
    });
    if (count !== ids.length) throw new AppError(400, "INVALID_CONTACTS", "Unknown contact id");
    user.autoSendContactIds = ids.map((id) => new Types.ObjectId(id));
  }
  await user.save();
  res.json({ user: publicUser(user) });
});
