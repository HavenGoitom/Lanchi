import { Types } from "mongoose";
import { env } from "../config/env";
import { RefreshToken } from "../models/RefreshToken";
import { randomToken, sha256Hex } from "../utils/crypto";

function ttlMs(): number {
  return Number(env.REFRESH_TOKEN_TTL_DAYS) * 24 * 60 * 60 * 1000;
}

/** Create a long-lived refresh token and return the raw value (only hashes are stored). */
export async function issueRefreshToken(userId: string, tokenVersion: number): Promise<string> {
  const raw = randomToken(48);
  await RefreshToken.create({
    userId: new Types.ObjectId(userId),
    tokenHash: sha256Hex(raw),
    tokenVersion,
    expiresAt: new Date(Date.now() + ttlMs()),
  });
  return raw;
}

/**
 * Atomically consume a refresh token (rotation): the record is deleted on use,
 * so a replayed token is rejected. Returns the owning session or null.
 */
export async function consumeRefreshToken(
  raw: string
): Promise<{ userId: string; tokenVersion: number } | null> {
  const record = await RefreshToken.findOneAndDelete({ tokenHash: sha256Hex(raw) });
  if (!record) return null;
  if (record.expiresAt.getTime() < Date.now()) return null;
  return { userId: String(record.userId), tokenVersion: record.tokenVersion };
}

export async function revokeRefreshToken(raw: string): Promise<void> {
  await RefreshToken.deleteOne({ tokenHash: sha256Hex(raw) });
}

export async function revokeAllUserRefreshTokens(userId: string): Promise<void> {
  await RefreshToken.deleteMany({ userId: new Types.ObjectId(userId) });
}
