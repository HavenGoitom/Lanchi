import { z } from "zod";
import { NearbyCache } from "../models/NearbyCache";
import type { ServicePlace } from "../models/NearbyCache";
import { normalizeEthiopianPhone } from "../utils/phone";
import {
  getSettings,
  normalizedFallbackPolice,
  normalizedFallbackTraffic,
} from "./settingsService";
import { extractJson, generateWithSearch } from "./geminiService";

const placeSchema = z.object({
  name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
});

const nearbySchema = z.object({
  police: placeSchema,
  traffic: placeSchema,
});

function roundCoord(n: number): number {
  return Math.round(n * 50) / 50;
}

function cacheKey(lat: number, lng: number): string {
  return `${roundCoord(lat)},${roundCoord(lng)}`;
}

function cleanPlace(raw: z.infer<typeof placeSchema> | undefined, fallbackPhone: string | null): ServicePlace {
  const phoneRaw = raw?.phone ?? null;
  const phone = phoneRaw ? normalizeEthiopianPhone(phoneRaw) : null;
  return {
    name: raw?.name?.trim() || "Unknown",
    phone: phone ?? fallbackPhone,
    address: raw?.address ?? null,
  };
}

export async function findNearbyServices(
  lat: number,
  lng: number
): Promise<{ police: ServicePlace; traffic: ServicePlace }> {
  const settings = await getSettings();
  const key = cacheKey(lat, lng);
  const cached = await NearbyCache.findOne({ key, expiresAt: { $gt: new Date() } });
  if (cached) {
    return applyFallback(cached.police, cached.traffic, settings);
  }

  const fallbackP = normalizedFallbackPolice(settings);
  const fallbackT = normalizedFallbackTraffic(settings);

  try {
    const prompt = `Find the nearest police station and the nearest traffic police office to coordinates ${lat},${lng} in Ethiopia, with phone numbers found on real pages. Respond ONLY with JSON {police:{name,phone,address}, traffic:{name,phone,address}}. Never invent a number; use null if unknown.`;
    const text = await generateWithSearch(prompt, 10_000);
    const parsed = nearbySchema.parse(extractJson(text));
    const police = cleanPlace(parsed.police, fallbackP);
    const traffic = cleanPlace(parsed.traffic, fallbackT);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await NearbyCache.findOneAndUpdate(
      { key },
      { key, police, traffic, expiresAt },
      { upsert: true }
    );
    return { police, traffic };
  } catch {
    return {
      police: { name: "Police (fallback)", phone: fallbackP, address: null },
      traffic: { name: "Traffic police (fallback)", phone: fallbackT, address: null },
    };
  }
}

function applyFallback(
  police: ServicePlace,
  traffic: ServicePlace,
  settings: Awaited<ReturnType<typeof getSettings>>
): { police: ServicePlace; traffic: ServicePlace } {
  const fallbackP = normalizedFallbackPolice(settings);
  const fallbackT = normalizedFallbackTraffic(settings);
  return {
    police: { ...police, phone: police.phone ?? fallbackP },
    traffic: { ...traffic, phone: traffic.phone ?? fallbackT },
  };
}
