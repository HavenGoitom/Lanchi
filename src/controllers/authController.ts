import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { User, type UserDoc } from "../models/User";
import { createUserLink } from "../services/linkTokenService";
import {
  consumeRefreshToken,
  issueRefreshToken,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
} from "../services/refreshTokenService";
import { readRefreshCookie, clearRefreshCookie, setRefreshCookie } from "../utils/authCookies";
import { encryptText, sha256Hex } from "../utils/crypto";
import { AppError, asyncHandler } from "../utils/errors";
import { requirePhone } from "../utils/phone";
import { publicUser } from "../utils/publicUser";

const FAYDA_PATTERN = /^\d{16}$/;

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100, "Password must be at most 100 characters")
  .superRefine((value, ctx) => {
    if (!/[A-Z]/.test(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one uppercase letter (A-Z)" });
    }
    if (!/[a-z]/.test(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one lowercase letter (a-z)" });
    }
    if (!/\d/.test(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one number (0-9)" });
    }
    if (!/[^A-Za-z0-9]/.test(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one special character (e.g. @ # $ ! % &)" });
    }
  });

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  phone: z.string().min(8, "Enter a valid phone number").max(20),
  faydaNumber: z
    .string()
    .trim()
    .regex(FAYDA_PATTERN, "Fayda FAN must be 16 digits and contain numbers only"),
  password: passwordSchema,
  sosDefaultMode: z.enum(["automatic", "manual"]).optional(),
});

export const loginSchema = z.object({
  phone: z.string().min(8).max(20),
  password: z.string().min(1),
});

function signAccessToken(userId: string, tokenVersion: number): string {
  const options: jwt.SignOptions = {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"],
  };
  return jwt.sign({ userId, tokenVersion }, env.JWT_SECRET, options);
}

/** Issue an access token plus a rotating refresh token, and persist the refresh cookie. */
async function issueSession(res: Response, user: UserDoc): Promise<{ token: string; user: ReturnType<typeof publicUser> }> {
  const token = signAccessToken(String(user._id), user.tokenVersion);
  const refreshToken = await issueRefreshToken(String(user._id), user.tokenVersion);
  setRefreshCookie(res, refreshToken);
  return { token, user: publicUser(user) };
}

function readRefreshToken(req: Request): string | null {
  const body = req.body as { refreshToken?: unknown } | undefined;
  if (typeof body?.refreshToken === "string" && body.refreshToken) return body.refreshToken;
  return readRefreshCookie(req);
}

function duplicateField(err: unknown): "phone" | "faydaNumber" | null {
  if ((err as { code?: number })?.code !== 11000) return null;
  const key = Object.keys((err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {})[0];
  if (key === "phone") return "phone";
  if (key === "faydaHash") return "faydaNumber";
  return "phone";
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = registerSchema.parse(req.body);
  const phone = requirePhone(body.phone);
  const fayda = body.faydaNumber;
  const faydaHash = sha256Hex(fayda);
  if (await User.findOne({ phone })) {
    throw new AppError(409, "PHONE_TAKEN", "This phone number is already registered");
  }
  if (await User.findOne({ faydaHash }).select("+faydaHash")) {
    throw new AppError(409, "FAYDA_TAKEN", "This Fayda number is already registered");
  }
  const enc = encryptText(fayda);
  const passwordHash = await bcrypt.hash(body.password, 10);
  let user: UserDoc;
  try {
    user = await User.create({
      name: body.name.trim(),
      phone,
      faydaCiphertext: enc.ciphertext,
      faydaIv: enc.iv,
      faydaTag: enc.tag,
      faydaHash,
      passwordHash,
      sosDefaultMode: body.sosDefaultMode ?? "automatic",
    });
  } catch (err) {
    // Unique indexes guard against races that the pre-checks above can miss.
    const field = duplicateField(err);
    if (field === "phone") throw new AppError(409, "PHONE_TAKEN", "This phone number is already registered");
    if (field === "faydaNumber") throw new AppError(409, "FAYDA_TAKEN", "This Fayda number is already registered");
    throw err;
  }
  const { url } = await createUserLink(String(user._id));
  const session = await issueSession(res, user);
  res.status(201).json({ ...session, telegramLinkUrl: url });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const body = loginSchema.parse(req.body);
  const phone = requirePhone(body.phone);
  const user = await User.findOne({ phone }).select("+passwordHash");
  if (!user) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid phone or password");
  const ok = await bcrypt.compare(body.password, user.passwordHash);
  if (!ok) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid phone or password");
  const session = await issueSession(res, user);
  res.json(session);
});

/** Rotate the refresh token and mint a fresh access token so sessions never lapse. */
export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const raw = readRefreshToken(req);
  if (!raw) throw new AppError(401, "NO_SESSION", "No active session");
  const consumed = await consumeRefreshToken(raw);
  if (!consumed) {
    clearRefreshCookie(res);
    throw new AppError(401, "INVALID_SESSION", "Session has expired");
  }
  const user = await User.findById(consumed.userId);
  if (!user || user.tokenVersion !== consumed.tokenVersion) {
    clearRefreshCookie(res);
    throw new AppError(401, "INVALID_SESSION", "Session has expired");
  }
  const session = await issueSession(res, user);
  res.json(session);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const raw = readRefreshToken(req);
  if (raw) await revokeRefreshToken(raw);
  clearRefreshCookie(res);
  res.json({ ok: true });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({ user: publicUser(req.userDoc!) });
});

export const telegramLink = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userDoc!;
  if (user.telegramChatId) {
    throw new AppError(400, "ALREADY_LINKED", "Telegram is already linked");
  }
  const { url } = await createUserLink(String(user._id));
  res.json({ telegramLinkUrl: url });
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  const user = req.userDoc!;
  user.tokenVersion += 1;
  await user.save();
  await revokeAllUserRefreshTokens(String(user._id));
  clearRefreshCookie(res);
  res.json({ ok: true });
});
