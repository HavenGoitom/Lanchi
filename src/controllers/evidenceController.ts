import type { Request, Response } from "express";
import { z } from "zod";
import { Evidence } from "../models/Evidence";
import { TrustedContact } from "../models/TrustedContact";
import { destroyAsset, signedUrl, uploadAuthenticated } from "../services/cloudinaryService";
import { findNearbyServices } from "../services/nearbyService";
import { deliverAuthorityMessage, deliverContactMessage } from "../services/notifyService";
import type { TelegramFile } from "../services/telegramService";
import { AppError, asyncHandler } from "../utils/errors";
import { mapsLink } from "../utils/maps";

const locSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

type Delivery = { type: "contact" | "police" | "traffic"; name: string; status: string };

async function autoSend(opts: {
  userId: string;
  name: string;
  phone: string;
  lat?: number;
  lng?: number;
  file: TelegramFile;
  autoSendPolice: boolean;
  autoSendTraffic: boolean;
  autoSendContactIds: string[];
}): Promise<Delivery[]> {
  const deliveries: Delivery[] = [];
  const loc =
    typeof opts.lat === "number" && typeof opts.lng === "number"
      ? mapsLink(opts.lat, opts.lng)
      : "location not provided";
  const caption = `Evidence from ${opts.name} (${opts.phone})\nLocation: ${loc}\nTime: ${new Date().toISOString()}`;

  const contacts = await TrustedContact.find({
    userId: opts.userId,
    _id: { $in: opts.autoSendContactIds },
  });
  for (const c of contacts) {
    const status = await deliverContactMessage({
      chatId: c.telegramChatId,
      text: caption,
      label: `${c.name} ${c.phone ?? ""}`.trim(),
      file: { ...opts.file, caption },
    });
    deliveries.push({ type: "contact", name: c.name, status });
  }

  const wantAuth =
    (opts.autoSendPolice || opts.autoSendTraffic) &&
    typeof opts.lat === "number" &&
    typeof opts.lng === "number";
  if (wantAuth) {
    const nearby = await findNearbyServices(opts.lat as number, opts.lng as number);
    if (opts.autoSendPolice) {
      for (const place of nearby.police) {
        const status = await deliverAuthorityMessage({
          place,
          role: "police",
          text: caption,
          file: { ...opts.file, caption },
        });
        deliveries.push({ type: "police", name: place.name, status });
      }
    }
    if (opts.autoSendTraffic) {
      for (const place of nearby.traffic) {
        const status = await deliverAuthorityMessage({
          place,
          role: "traffic",
          text: caption,
          file: { ...opts.file, caption },
        });
        deliveries.push({ type: "traffic", name: place.name, status });
      }
    }
  }
  return deliveries;
}

async function saveEvidence(req: Request, kind: "image" | "recording") {
  const file = req.file;
  if (!file) throw new AppError(400, "FILE_REQUIRED", "File is required");
  const loc = locSchema.parse(req.body);
  const resourceType = kind === "image" ? "image" : "video";
  const uploaded = await uploadAuthenticated(file.buffer, resourceType, file.originalname);
  const doc = await Evidence.create({
    userId: req.user!.userId,
    kind,
    publicId: uploaded.publicId,
    resourceType,
    originalName: file.originalname,
    lat: loc.lat ?? null,
    lng: loc.lng ?? null,
  });
  const user = req.userDoc!;
  let deliveries: Delivery[] = [];
  if (user.evidenceSaveMode === "automatic") {
    deliveries = await autoSend({
      userId: String(user._id),
      name: user.name,
      phone: user.phone,
      lat: loc.lat,
      lng: loc.lng,
      file: { buffer: file.buffer, filename: file.originalname, caption: file.originalname },
      autoSendPolice: user.autoSendPolice,
      autoSendTraffic: user.autoSendTraffic,
      autoSendContactIds: user.autoSendContactIds.map(String),
    });
  }
  return {
    id: String(doc._id),
    kind: doc.kind,
    createdAt: doc.createdAt,
    lat: doc.lat,
    lng: doc.lng,
    deliveries,
  };
}

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  const result = await saveEvidence(req, "image");
  res.status(201).json(result);
});

export const uploadRecording = asyncHandler(async (req: Request, res: Response) => {
  const result = await saveEvidence(req, "recording");
  res.status(201).json(result);
});

export const listImages = asyncHandler(async (req: Request, res: Response) => {
  const rows = await Evidence.find({ userId: req.user!.userId, kind: "image" }).sort({ createdAt: -1 });
  res.json({
    images: rows.map((r) => ({
      id: String(r._id),
      url: signedUrl(r.publicId, r.resourceType),
      createdAt: r.createdAt,
      lat: r.lat,
      lng: r.lng,
    })),
  });
});

export const listRecordings = asyncHandler(async (req: Request, res: Response) => {
  const rows = await Evidence.find({ userId: req.user!.userId, kind: "recording" }).sort({ createdAt: -1 });
  res.json({
    recordings: rows.map((r) => ({
      id: String(r._id),
      url: signedUrl(r.publicId, r.resourceType),
      createdAt: r.createdAt,
      lat: r.lat,
      lng: r.lng,
    })),
  });
});

export const deleteEvidence = asyncHandler(async (req: Request, res: Response) => {
  const row = await Evidence.findOne({ _id: req.params.id, userId: req.user!.userId });
  if (!row) throw new AppError(404, "NOT_FOUND", "Evidence not found");
  try {
    await destroyAsset(row.publicId, row.resourceType);
  } catch {
    /* ignore remote delete failures */
  }
  await row.deleteOne();
  res.json({ ok: true });
});
