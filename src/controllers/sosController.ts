import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env";
import { SOSReport, SOSRecipient, SosDiscovery, SosSource } from "../models/SOSReport";
import type { ServicePlace } from "../models/NearbyCache";
import { TrustedContact } from "../models/TrustedContact";
import { User } from "../models/User";
import { findNearbyServices } from "../services/nearbyService";
import {
  chatIdForPhone,
  deliverAuthorityMessage,
  deliverContactMessage,
  isTestDelivery,
  sendToTestRecipient,
} from "../services/notifyService";
import { decryptText, randomToken } from "../utils/crypto";
import { AppError, asyncHandler } from "../utils/errors";
import { mapsLink } from "../utils/maps";

export const sosSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

type PublicResult = {
  kind: "test" | "place";
  category: string;
  name: string;
  label: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  sourceUrl: string | null;
};

function placeSummary(list: ServicePlace[]) {
  const first = list[0];
  return {
    name: first?.name ?? "",
    phone: first?.phone ?? null,
    address: first?.address ?? null,
  };
}

function toDiscovery(place: ServicePlace): SosDiscovery {
  return {
    category: place.category,
    name: place.name,
    phone: place.phone,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    sourceUrl: place.sourceUrl,
  };
}

export function presentResults(discoveries: SosDiscovery[]): PublicResult[] {
  const places: PublicResult[] = discoveries.map((place) => ({
    kind: "place",
    category: place.category === "police" ? "Police station" : "Traffic center",
    name: place.name,
    label: null,
    phone: place.phone,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    sourceUrl: place.sourceUrl,
  }));
  if (!isTestDelivery()) return places;
  return [
    {
      kind: "test",
      category: "Test",
      name: "TEST RECIPIENT",
      label: "TEST RECIPIENT",
      phone: env.TEST_RECIPIENT_PHONE,
      address: null,
      lat: null,
      lng: null,
      sourceUrl: null,
    },
    ...places,
  ];
}

function authorityText(opts: {
  id: string;
  name: string;
  phone: string;
  fayda: string;
  map: string;
  validateUrl: string;
}): string {
  return [
    "EMERGENCY SOS REQUEST",
    "",
    "A woman has requested immediate emergency assistance.",
    "",
    `Emergency ID: ${opts.id}`,
    `Full name: ${opts.name}`,
    `Phone: ${opts.phone}`,
    `Fayda FAN: ${opts.fayda}`,
    `Google Maps: ${opts.map}`,
    `Validate: ${opts.validateUrl}`,
  ].join("\n");
}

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
  const reportId = new mongoose.Types.ObjectId();
  const validateUrl = `${env.PUBLIC_BASE_URL.replace(/\/$/, "")}/validate/${validationToken}`;
  const fayda = decryptText(user.faydaCiphertext, user.faydaIv, user.faydaTag);
  const alertText = authorityText({
    id: String(reportId),
    name: user.name,
    phone: user.phone,
    fayda,
    map,
    validateUrl,
  });

  const contacts = await TrustedContact.find({ userId: user._id });
  const nearby = await findNearbyServices(lat, lng);
  const discoveries = [...nearby.police, ...nearby.traffic].map(toDiscovery);
  const recipients: SOSRecipient[] = [];

  if (isTestDelivery()) {
    const lines = [
      alertText,
      "",
      "[TEST] This alert was not sent to real police, traffic offices, or trusted contacts.",
    ];
    for (const place of discoveries) {
      lines.push(`[TEST] would have gone to: ${place.name} ${place.phone ?? "unknown"}`);
    }
    for (const contact of contacts) {
      lines.push(`[TEST] would have gone to: ${contact.name} ${contact.phone ?? "unknown"}`);
    }
    const status = await sendToTestRecipient(lines.join("\n"));
    recipients.push({
      type: "contact",
      name: "TEST RECIPIENT",
      phone: env.TEST_RECIPIENT_PHONE,
      status,
    });
  } else {
    const contactText = [
      "EMERGENCY SOS REQUEST",
      "",
      "A woman has requested immediate emergency assistance.",
      "",
      `Emergency ID: ${String(reportId)}`,
      `Full name: ${user.name}`,
      `Phone: ${user.phone}`,
      `Google Maps: ${map}`,
      `Time: ${when}`,
    ].join("\n");
    for (const contact of contacts) {
      const status = await deliverContactMessage({
        chatId: contact.telegramChatId,
        text: contactText,
        label: `${contact.name} ${contact.phone ?? ""}`.trim(),
      });
      recipients.push({ type: "contact", name: contact.name, phone: contact.phone, status });
    }
    for (const place of nearby.police) {
      const status = await deliverAuthorityMessage({ place, role: "police", text: alertText });
      recipients.push({ type: "police", name: place.name, phone: place.phone, status });
    }
    for (const place of nearby.traffic) {
      const status = await deliverAuthorityMessage({ place, role: "traffic", text: alertText });
      recipients.push({ type: "traffic", name: place.name, phone: place.phone, status });
    }
  }

  const policeSources: SosSource[] = nearby.policeSources.map((source) => ({
    title: source.title,
    uri: source.uri,
  }));
  const trafficSources: SosSource[] = nearby.trafficSources.map((source) => ({
    title: source.title,
    uri: source.uri,
  }));

  const report = await SOSReport.create({
    _id: reportId,
    userId: user._id,
    lat,
    lng,
    occurredAt,
    validity: "pending",
    validationToken,
    recipients,
    police: placeSummary(nearby.police),
    traffic: placeSummary(nearby.traffic),
    discoveries,
    policeSources,
    trafficSources,
  });

  res.status(201).json({
    id: String(report._id),
    occurredAt,
    validity: report.validity,
    deliveryMode: env.SOS_DELIVERY_MODE,
    police: placeSummary(nearby.police),
    traffic: placeSummary(nearby.traffic),
    results: presentResults(discoveries),
    sources: { police: policeSources, traffic: trafficSources },
    deliveries: recipients.map((item) => ({ type: item.type, name: item.name, status: item.status })),
  });
});

export const sosMessageSchema = z.object({
  phone: z.string().min(3).max(30),
});

/** Relay a short emergency text to one of the report's recipients through the bot. */
export const notifySosRecipient = asyncHandler(async (req: Request, res: Response) => {
  const { phone } = sosMessageSchema.parse(req.body);
  const reportId = String(req.params.id);
  if (!mongoose.isValidObjectId(reportId)) {
    throw new AppError(404, "NOT_FOUND", "Report not found");
  }
  const report = await SOSReport.findOne({ _id: reportId, userId: req.user!.userId });
  if (!report) throw new AppError(404, "NOT_FOUND", "Report not found");

  const allowed = new Set(
    presentResults(report.discoveries ?? []).map((row) => row.phone).filter(Boolean) as string[]
  );
  if (!allowed.has(phone)) {
    throw new AppError(400, "UNKNOWN_RECIPIENT", "Unknown recipient number");
  }

  const user = await User.findById(req.user!.userId);
  const text = [
    "EMERGENCY SOS REQUEST",
    "",
    "A woman has requested immediate emergency assistance.",
    "",
    `Emergency ID: ${String(report._id)}`,
    `Full name: ${user?.name ?? "Unknown"}`,
    `Phone: ${user?.phone ?? "Unknown"}`,
    `Google Maps: ${mapsLink(report.lat, report.lng)}`,
    `Time: ${report.occurredAt.toISOString()}`,
  ].join("\n");

  const status = isTestDelivery()
    ? await deliverContactMessage({ chatId: null, text, label: phone })
    : await deliverContactMessage({ chatId: await chatIdForPhone(phone), text });
  res.json({ status });
});

export const sosHistory = asyncHandler(async (req: Request, res: Response) => {
  const rows = await SOSReport.find({ userId: req.user!.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({
    reports: rows.map((report) => ({
      id: String(report._id),
      occurredAt: report.occurredAt,
      validity: report.validity,
      deliveryMode: env.SOS_DELIVERY_MODE,
      police: { name: report.police.name, phone: report.police.phone },
      traffic: { name: report.traffic.name, phone: report.traffic.phone },
      results: presentResults(report.discoveries ?? []),
      sources: {
        police: report.policeSources ?? [],
        traffic: report.trafficSources ?? [],
      },
      deliveries: report.recipients.map((item) => ({ type: item.type, name: item.name, status: item.status })),
    })),
  });
});
