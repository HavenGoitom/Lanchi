import { TelegramContact } from "../models/TelegramContact";
import type { DeliveryStatus } from "../models/SOSReport";
import type { ServicePlace } from "../models/NearbyCache";
import { getSettings, normalizedTestRecipient } from "./settingsService";
import { sendTelegram, TelegramFile } from "./telegramService";

export async function chatIdForPhone(phone: string | null): Promise<string | null> {
  if (!phone) return null;
  const row = await TelegramContact.findOne({ phone });
  return row?.chatId ?? null;
}

export async function deliverAuthorityMessage(opts: {
  place: ServicePlace;
  role: "police" | "traffic";
  text: string;
  file?: TelegramFile;
}): Promise<DeliveryStatus> {
  const settings = await getSettings();
  const destPhone = opts.place.phone;

  if (settings.testMode) {
    const testPhone = normalizedTestRecipient(settings);
    const chatId = await chatIdForPhone(testPhone);
    const prefix = `[TEST] would have gone to: ${opts.place.name} ${destPhone ?? "unknown"}\n\n`;
    if (!chatId) return "not_on_telegram";
    if (opts.file) {
      return sendTelegram(chatId, { ...opts.file, caption: prefix + (opts.file.caption ?? opts.text) });
    }
    return sendTelegram(chatId, prefix + opts.text);
  }

  if (!destPhone) return "failed";
  const chatId = await chatIdForPhone(destPhone);
  if (!chatId) return "not_on_telegram";
  if (opts.file) {
    return sendTelegram(chatId, opts.file);
  }
  return sendTelegram(chatId, opts.text);
}

export async function deliverContactMessage(opts: {
  chatId: string | null;
  text: string;
  file?: TelegramFile;
}): Promise<DeliveryStatus> {
  if (!opts.chatId) return "not_linked";
  if (opts.file) {
    return sendTelegram(opts.chatId, { ...opts.file, caption: opts.file.caption ?? opts.text });
  }
  return sendTelegram(opts.chatId, opts.text);
}
