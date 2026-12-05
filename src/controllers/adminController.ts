import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { Admin } from "../models/Admin";
import { AppSettings } from "../models/AppSettings";
import { DriverReport } from "../models/DriverReport";
import { ResearchPaper } from "../models/ResearchPaper";
import { SOSReport } from "../models/SOSReport";
import { TelegramContact } from "../models/TelegramContact";
import { UnblockRequest } from "../models/UnblockRequest";
import { User } from "../models/User";
import { regenerate } from "../services/questionnaireService";
import { clearSettingsCache, getSettings } from "../services/settingsService";
import { AppError, asyncHandler } from "../utils/errors";
import { normalizeEthiopianPhone, requirePhone } from "../utils/phone";

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const adminPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(100),
});

export const adminSettingsSchema = z.object({
  maxInvalidReports: z.number().int().min(1).max(100).optional(),
  aiQuestionCount: z.number().int().min(1).max(20).optional(),
  mythQuizCount: z.number().int().min(1).max(20).optional(),
  driverReportsAutoPublish: z.boolean().optional(),
  testMode: z.boolean().optional(),
  testRecipientPhone: z.string().min(8).max(20).optional(),
  fallbackPolicePhone: z.string().max(20).optional(),
  fallbackTrafficPhone: z.string().max(20).optional(),
});

export const unblockActionSchema = z.object({
  action: z.enum(["approve", "reject"]),
});

export const driverStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "pending"]),
});

export const regenerateSchema = z.object({
  module: z.enum(["risk", "myths"]),
});

export const paperTextSchema = z.object({
  title: z.string().max(200).optional(),
  text: z.string().min(1).optional(),
});

export const groupLinkSchema = z.object({
  phone: z.string().min(8).max(20),
  chatId: z.string().min(1).max(64),
});

function adminToken(adminId: string): string {
  return jwt.sign({ adminId }, env.ADMIN_JWT_SECRET, { expiresIn: "7d" });
}

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const body = adminLoginSchema.parse(req.body);
  const admin = await Admin.findOne({ email: body.email.toLowerCase() }).select("+passwordHash");
  if (!admin) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  const ok = await bcrypt.compare(body.password, admin.passwordHash);
  if (!ok) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  res.json({ token: adminToken(String(admin._id)) });
});

export const adminPassword = asyncHandler(async (req: Request, res: Response) => {
  const body = adminPasswordSchema.parse(req.body);
  const admin = await Admin.findById(req.adminId).select("+passwordHash");
  if (!admin) throw new AppError(401, "UNAUTHORIZED", "Invalid token");
  const ok = await bcrypt.compare(body.currentPassword, admin.passwordHash);
  if (!ok) throw new AppError(401, "INVALID_CREDENTIALS", "Current password is wrong");
  admin.passwordHash = await bcrypt.hash(body.newPassword, 10);
  await admin.save();
  res.json({ ok: true });
});

export const getAdminSettings = asyncHandler(async (_req: Request, res: Response) => {
  const s = await getSettings();
  res.json(serializeSettings(s));
});

export const putAdminSettings = asyncHandler(async (req: Request, res: Response) => {
  const body = adminSettingsSchema.parse(req.body);
  const s = await getSettings();
  if (body.maxInvalidReports !== undefined) s.maxInvalidReports = body.maxInvalidReports;
  if (body.aiQuestionCount !== undefined) s.aiQuestionCount = body.aiQuestionCount;
  if (body.mythQuizCount !== undefined) s.mythQuizCount = body.mythQuizCount;
  if (body.driverReportsAutoPublish !== undefined) s.driverReportsAutoPublish = body.driverReportsAutoPublish;
  if (body.testMode !== undefined) s.testMode = body.testMode;
  if (body.testRecipientPhone !== undefined) {
    s.testRecipientPhone = requirePhone(body.testRecipientPhone);
  }
  if (body.fallbackPolicePhone !== undefined) {
    s.fallbackPolicePhone = body.fallbackPolicePhone
      ? (normalizeEthiopianPhone(body.fallbackPolicePhone) ?? "")
      : "";
  }
  if (body.fallbackTrafficPhone !== undefined) {
    s.fallbackTrafficPhone = body.fallbackTrafficPhone
      ? (normalizeEthiopianPhone(body.fallbackTrafficPhone) ?? "")
      : "";
  }
  await s.save();
  clearSettingsCache();
  const fresh = await AppSettings.findById(s._id);
  res.json(serializeSettings(fresh!));
});

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await User.find().sort({ createdAt: -1 }).limit(500);
  res.json({
    users: rows.map((u) => ({
      id: String(u._id),
      name: u.name,
      phone: u.phone,
      telegramLinked: Boolean(u.telegramChatId),
      isBlocked: u.isBlocked,
      invalidCount: u.invalidCount,
      createdAt: u.createdAt,
    })),
  });
});

export const blockUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: true }, { new: true });
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  res.json({ id: String(user._id), isBlocked: user.isBlocked });
});

export const unblockUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: false, invalidCount: 0 },
    { new: true }
  );
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  res.json({ id: String(user._id), isBlocked: user.isBlocked, invalidCount: user.invalidCount });
});

export const listUnblockRequests = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await UnblockRequest.find().sort({ createdAt: -1 }).limit(200).populate("userId", "name phone isBlocked");
  res.json({
    requests: rows.map((r) => ({
      id: String(r._id),
      message: r.message,
      status: r.status,
      user: r.userId,
      createdAt: r.createdAt,
    })),
  });
});

export const decideUnblock = asyncHandler(async (req: Request, res: Response) => {
  const { action } = unblockActionSchema.parse(req.body);
  const row = await UnblockRequest.findById(req.params.id);
  if (!row) throw new AppError(404, "NOT_FOUND", "Request not found");
  if (row.status !== "pending") throw new AppError(409, "ALREADY_DECIDED", "Request already decided");
  if (action === "approve") {
    row.status = "approved";
    await User.findByIdAndUpdate(row.userId, { isBlocked: false, invalidCount: 0 });
  } else {
    row.status = "rejected";
  }
  await row.save();
  res.json({ id: String(row._id), status: row.status });
});

export const listSosReports = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await SOSReport.find().sort({ createdAt: -1 }).limit(200).populate("userId", "name phone isBlocked invalidCount");
  res.json({
    reports: rows.map((r) => ({
      id: String(r._id),
      user: r.userId,
      time: r.occurredAt,
      validity: r.validity,
      deliveries: r.recipients,
      police: r.police,
      traffic: r.traffic,
    })),
  });
});

export const createPaper = asyncHandler(async (req: Request, res: Response) => {
  let title = "Untitled";
  let text = "";
  if (req.file) {
    const pdfParse = (await import("pdf-parse")).default as (b: Buffer) => Promise<{ text: string }>;
    const parsed = await pdfParse(req.file.buffer);
    text = parsed.text.trim();
    title = req.file.originalname || title;
  }
  const body = paperTextSchema.parse(req.body ?? {});
  if (body.title) title = body.title;
  if (body.text) text = body.text;
  if (!text) throw new AppError(400, "TEXT_REQUIRED", "Provide a PDF or pasted text");
  const paper = await ResearchPaper.create({ title, text });
  res.status(201).json({
    id: String(paper._id),
    title: paper.title,
    createdAt: paper.createdAt,
  });
});

export const listPapers = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await ResearchPaper.find().sort({ createdAt: -1 });
  res.json({
    papers: rows.map((p) => ({
      id: String(p._id),
      title: p.title,
      text: p.text,
      createdAt: p.createdAt,
    })),
  });
});

export const deletePaper = asyncHandler(async (req: Request, res: Response) => {
  const row = await ResearchPaper.findByIdAndDelete(req.params.id);
  if (!row) throw new AppError(404, "NOT_FOUND", "Paper not found");
  res.json({ ok: true });
});

export const regenerateQuestionnaires = asyncHandler(async (req: Request, res: Response) => {
  const { module } = regenerateSchema.parse(req.body);
  const payload = await regenerate(module);
  res.json({ module, questions: payload });
});

export const listDriverReportsAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await DriverReport.find().sort({ createdAt: -1 }).limit(300);
  res.json({
    reports: rows.map((r) => ({
      id: String(r._id),
      platform: r.platform,
      plateNumber: r.plateNumber,
      driverName: r.driverName,
      description: r.description,
      status: r.status,
      createdAt: r.createdAt,
    })),
  });
});

export const updateDriverReport = asyncHandler(async (req: Request, res: Response) => {
  const { status } = driverStatusSchema.parse(req.body);
  const row = await DriverReport.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!row) throw new AppError(404, "NOT_FOUND", "Report not found");
  res.json({ id: String(row._id), status: row.status });
});

export const telegramGroupLink = asyncHandler(async (req: Request, res: Response) => {
  const body = groupLinkSchema.parse(req.body);
  const phone = requirePhone(body.phone);
  const row = await TelegramContact.findOneAndUpdate(
    { chatId: body.chatId },
    { phone, chatId: body.chatId, isGroup: true },
    { upsert: true, new: true }
  );
  res.json({ phone: row.phone, chatId: row.chatId, isGroup: row.isGroup });
});

function serializeSettings(s: {
  maxInvalidReports: number;
  aiQuestionCount: number;
  mythQuizCount: number;
  driverReportsAutoPublish: boolean;
  testMode: boolean;
  testRecipientPhone: string;
  fallbackPolicePhone: string;
  fallbackTrafficPhone: string;
}) {
  return {
    maxInvalidReports: s.maxInvalidReports,
    aiQuestionCount: s.aiQuestionCount,
    mythQuizCount: s.mythQuizCount,
    driverReportsAutoPublish: s.driverReportsAutoPublish,
    testMode: s.testMode,
    testRecipientPhone: s.testRecipientPhone,
    fallbackPolicePhone: s.fallbackPolicePhone,
    fallbackTrafficPhone: s.fallbackTrafficPhone,
    deliveryMode: env.SOS_DELIVERY_MODE,
    envTestRecipientPhone: env.TEST_RECIPIENT_PHONE,
  };
}
