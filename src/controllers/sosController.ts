import type { Request, Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { SOSReport, SOSRecipient } from "../models/SOSReport";
import { TrustedContact } from "../models/TrustedContact";
import { User } from "../models/User";
import { findNearbyServices } from "../services/nearbyService";
import { deliverAuthorityMessage, deliverContactMessage } from "../services/notifyService";
import { decryptText } from "../utils/crypto";
import { randomToken } from "../utils/crypto";
import { AppError, asyncHandler } from "../utils/errors";
import { mapsLink } from "../utils/maps";

export const sosSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const createSos = asyncHandler(async (req: Request, res: Response) => {
  const { lat, lng } = sosSchema.parse(req.body);
  const user = await User.findById(req.user!.userId).select(
    "+faydaCiphertext +faydaIv +faydaTag +name +phone +telegramChatId"
  );
  if (!user) throw new AppError(401, "UNAUTHORIZED", "Invalid token");
  if (!user.telegramChatId) {
    throw new AppError(403, "TELEGRAM_REQUIRED", "Link Telegram before using SOS");
  }

  const occurredAt = new Date();
  const when = occurredAt.toISOString();
  const map = mapsLink(lat, lng);
  const validationToken = randomToken();
  const validateUrl = `${env.PUBLIC_BASE_URL.replace(/\/$/, "")}/validate/${validationToken}`;

  const contacts = await TrustedContact.find({ userId: user._id });
  const contactText = `SOS from ${user.name} (${user.phone})\nLocation: ${map}\nTime: ${when}`;

  const contactPromise = Promise.all(
    contacts.map(async (c) => {
      const status = await deliverContactMessage({ chatId: c.telegramChatId, text: contactText });
      const row: SOSRecipient = {
        type: "contact",
        name: c.name,
        phone: c.phone,
        status,
      };
      return row;
    })
  );

  const nearbyPromise = findNearbyServices(lat, lng);
  const [contactRecipients, nearby] = await Promise.all([contactPromise, nearbyPromise]);

  const fayda = decryptText(user.faydaCiphertext, user.faydaIv, user.faydaTag);
  const authorityText =
    `SOS EMERGENCY\nName: ${user.name}\nPhone: ${user.phone}\nFayda: ${fayda}\n` +
    `Location: ${map}\nTime: ${when}\nValidate this report: ${validateUrl}`;

  const [policeStatus, trafficStatus] = await Promise.all([
    deliverAuthorityMessage({ place: nearby.police, role: "police", text: authorityText }),
    deliverAuthorityMessage({ place: nearby.traffic, role: "traffic", text: authorityText }),
  ]);

  const recipients: SOSRecipient[] = [
    ...contactRecipients,
    { type: "police", name: nearby.police.name, phone: nearby.police.phone, status: policeStatus },
    { type: "traffic", name: nearby.traffic.name, phone: nearby.traffic.phone, status: trafficStatus },
  ];

  const report = await SOSReport.create({
    userId: user._id,
    lat,
    lng,
    occurredAt,
    validity: "pending",
    validationToken,
    recipients,
    police: nearby.police,
    traffic: nearby.traffic,
  });

  res.status(201).json({
    id: String(report._id),
    occurredAt,
    validity: report.validity,
    police: { name: nearby.police.name, phone: nearby.police.phone, address: nearby.police.address },
    traffic: { name: nearby.traffic.name, phone: nearby.traffic.phone, address: nearby.traffic.address },
    deliveries: recipients.map((r) => ({ type: r.type, name: r.name, status: r.status })),
  });
});

export const sosHistory = asyncHandler(async (req: Request, res: Response) => {
  const rows = await SOSReport.find({ userId: req.user!.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({
    reports: rows.map((r) => ({
      id: String(r._id),
      occurredAt: r.occurredAt,
      validity: r.validity,
      police: { name: r.police.name, phone: r.police.phone },
      traffic: { name: r.traffic.name, phone: r.traffic.phone },
      deliveries: r.recipients.map((x) => ({ type: x.type, name: x.name, status: x.status })),
    })),
  });
});
