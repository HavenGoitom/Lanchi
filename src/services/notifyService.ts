import { env } from "../config/env";
import { TelegramContact } from "../models/TelegramContact";
import type { DeliveryStatus } from "../models/SOSReport";
import type { ServicePlace } from "../models/NearbyCache";
import { User } from "../models/User";
import { normalizeEthiopianPhone } from "../utils/phone";
import { sendTelegram, TelegramFile } from "./telegramService";

export function isTestDelivery(): boolean {
  return env.SOS_DELIVERY_MODE !== "real";
}

export async function chatIdForPhone(phone: string | null): Promise<string | null> {
  if (!phone) return null;
  const row = await TelegramContact.findOne({ phone });
  return row?.chatId ?? null;
}

export async function resolveTestChatId(): Promise<string | null> {
  const phone = normalizeEthiopianPhone(env.TEST_RECIPIENT_PHONE);
  if (!phone) return null;
  const fromContact = await chatIdForPhone(phone);
  if (fromContact) return fromContact;
  const user = await User.findOne({ phone }).select("telegramChatId");
  return user?.telegramChatId ?? null;
}

export async function sendToTestRecipient(text: string): Promise<DeliveryStatus> {
  const chatId = await resolveTestChatId();
  if (!chatId) return "not_on_telegram";
  return sendTelegram(chatId, text);
}

export async function deliverAuthorityMessage(opts: {
  place: ServicePlace;
  role: "police" | "traffic";
  text: string;
  file?: TelegramFile;
}): Promise<DeliveryStatus> {
  if (isTestDelivery()) {
    const chatId = await resolveTestChatId();
    const prefix = `[TEST] would have gone to: ${opts.place.name} ${opts.place.phone ?? "unknown"}\n\n`;
    if (!chatId) return "not_on_telegram";
    if (opts.file) {
      return sendTelegram(chatId, { ...opts.file, caption: prefix + (opts.file.caption ?? opts.text) });
    }
    return sendTelegram(chatId, prefix + opts.text);
  }

  if (!opts.place.phone) return "failed";
  const chatId = await chatIdForPhone(opts.place.phone);
  if (!chatId) return "not_on_telegram";
  if (opts.file) return sendTelegram(chatId, opts.file);
  return sendTelegram(chatId, opts.text);
}

export async function deliverContactMessage(opts: {
  chatId: string | null;
  text: string;
  file?: TelegramFile;
  label?: string;
}): Promise<DeliveryStatus> {
  if (isTestDelivery()) {
    const chatId = await resolveTestChatId();
    const prefix = `[TEST] would have gone to: ${opts.label ?? "trusted contact"}\n\n`;
    if (!chatId) return "not_on_telegram";
    if (opts.file) {
      return sendTelegram(chatId, { ...opts.file, caption: prefix + (opts.file.caption ?? opts.text) });
    }
    return sendTelegram(chatId, prefix + opts.text);
  }

  if (!opts.chatId) return "not_linked";
  if (opts.file) {
    return sendTelegram(opts.chatId, { ...opts.file, caption: opts.file.caption ?? opts.text });
  }
  return sendTelegram(opts.chatId, opts.text);
}
