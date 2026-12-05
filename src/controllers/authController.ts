import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { User } from "../models/User";
import { createUserLink } from "../services/linkTokenService";
import { encryptText, sha256Hex } from "../utils/crypto";
import { AppError, asyncHandler } from "../utils/errors";
import { requirePhone } from "../utils/phone";
import { publicUser } from "../utils/publicUser";

export const registerSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().min(8).max(20),
  faydaNumber: z.string().min(4).max(64),
  password: z.string().min(6).max(100),
});

export const loginSchema = z.object({
  phone: z.string().min(8).max(20),
  password: z.string().min(1),
});

function userToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ userId, tokenVersion }, env.JWT_SECRET, { expiresIn: "365d" });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = registerSchema.parse(req.body);
  const phone = requirePhone(body.phone);
  const faydaHash = sha256Hex(body.faydaNumber.trim());
  if (await User.findOne({ phone })) {
    throw new AppError(409, "PHONE_TAKEN", "Phone already registered");
  }
  if (await User.findOne({ faydaHash }).select("+faydaHash")) {
    throw new AppError(409, "FAYDA_TAKEN", "Fayda number already registered");
  }
  const enc = encryptText(body.faydaNumber.trim());
  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await User.create({
    name: body.name.trim(),
    phone,
    faydaCiphertext: enc.ciphertext,
    faydaIv: enc.iv,
    faydaTag: enc.tag,
    faydaHash,
    passwordHash,
  });
  const { url } = await createUserLink(String(user._id));
  res.status(201).json({
    token: userToken(String(user._id), user.tokenVersion),
    user: publicUser(user),
    telegramLinkUrl: url,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const body = loginSchema.parse(req.body);
  const phone = requirePhone(body.phone);
  const user = await User.findOne({ phone }).select("+passwordHash");
  if (!user) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid phone or password");
  const ok = await bcrypt.compare(body.password, user.passwordHash);
  if (!ok) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid phone or password");
  res.json({
    token: userToken(String(user._id), user.tokenVersion),
    user: publicUser(user),
  });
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
  res.json({ ok: true });
});
