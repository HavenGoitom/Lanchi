import { AppSettings, AppSettingsDoc } from "../models/AppSettings";
import { normalizeEthiopianPhone } from "../utils/phone";

let cache: { data: AppSettingsDoc; at: number } | null = null;
const TTL_MS = 30_000;

export function clearSettingsCache(): void {
  cache = null;
}

export async function getSettings(): Promise<AppSettingsDoc> {
  if (cache && Date.now() - cache.at < TTL_MS) {
    return cache.data;
  }
  let doc = await AppSettings.findOne();
  if (!doc) {
    doc = await AppSettings.create({});
  }
  cache = { data: doc, at: Date.now() };
  return doc;
}

export function normalizedTestRecipient(settings: AppSettingsDoc): string | null {
  return normalizeEthiopianPhone(settings.testRecipientPhone);
}

export function normalizedFallbackPolice(settings: AppSettingsDoc): string | null {
  return settings.fallbackPolicePhone
    ? normalizeEthiopianPhone(settings.fallbackPolicePhone)
    : null;
}

export function normalizedFallbackTraffic(settings: AppSettingsDoc): string | null {
  return settings.fallbackTrafficPhone
    ? normalizeEthiopianPhone(settings.fallbackTrafficPhone)
    : null;
}
