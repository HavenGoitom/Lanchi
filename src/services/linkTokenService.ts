import { TelegramLinkToken } from "../models/TelegramLinkToken";
import { randomToken } from "../utils/crypto";
import { buildLink } from "../utils/telegramLink";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function createUserLink(userId: string): Promise<{ token: string; url: string }> {
  await TelegramLinkToken.updateMany({ prefix: "u", userId, used: false }, { used: true });
  const token = randomToken();
  await TelegramLinkToken.create({
    prefix: "u",
    token,
    userId,
    expiresAt: new Date(Date.now() + DAY_MS),
  });
  return { token, url: buildLink("u", token) };
}

export async function createContactLink(contactId: string): Promise<{ token: string; url: string }> {
  await TelegramLinkToken.updateMany({ prefix: "c", contactId, used: false }, { used: true });
  const token = randomToken();
  await TelegramLinkToken.create({
    prefix: "c",
    token,
    contactId,
    expiresAt: new Date(Date.now() + DAY_MS),
  });
  return { token, url: buildLink("c", token) };
}
