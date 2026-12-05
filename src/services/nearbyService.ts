import { z } from "zod";
import { NearbyCache } from "../models/NearbyCache";
import type { ServicePlace } from "../models/NearbyCache";
import type { SearchSource } from "./geminiService";
import { normalizeEthiopianPhone } from "../utils/phone";
import { extractJson, generateWithSearch } from "./geminiService";

const placeSchema = z.object({
  name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  sourceUrl: z.string().nullable().optional(),
});

export type NearbyServices = {
  police: ServicePlace[];
  traffic: ServicePlace[];
  policeSources: SearchSource[];
  trafficSources: SearchSource[];
};

function roundCoord(n: number): number {
  return Math.round(n * 50) / 50;
}

function cacheKey(lat: number, lng: number): string {
  return `v2:${roundCoord(lat)},${roundCoord(lng)}`;
}

function emptyNearby(): NearbyServices {
  return { police: [], traffic: [], policeSources: [], trafficSources: [] };
}

function promptFor(category: "police" | "traffic", lat: number, lng: number): string {
  const who =
    category === "police"
      ? "police stations, police offices, and police departments. Do not include traffic police."
      : "traffic police offices, traffic control offices, and traffic management departments that organize vehicles and lanes in Ethiopia. Do not include regular police stations.";
  return `Category: ${category}
Find up to 5 nearby ${who}
Coordinates: ${lat},${lng} in Ethiopia.
Use Google Search. Respond ONLY with a JSON array of objects {name, phone, address, lat, lng, sourceUrl}.
Every object needs the source page URL where the contact details were found.
Never invent a name, phone, or address. Use null when a field was not on the page. If you cannot find a sourced office, return [].`;
}

function parsePlaces(
  text: string,
  sources: SearchSource[],
  category: "police" | "traffic"
): ServicePlace[] {
  if (sources.length === 0) return [];
  let parsed: unknown;
  try {
    parsed = extractJson(text);
  } catch {
    return [];
  }
  const rows = z.array(placeSchema).safeParse(parsed);
  if (!rows.success) return [];
  const places: ServicePlace[] = [];
  for (const row of rows.data) {
    const name = row.name?.trim();
    if (!name) continue;
    places.push({
      name,
      phone: row.phone ? normalizeEthiopianPhone(row.phone) : null,
      address: row.address?.trim() || null,
      lat: typeof row.lat === "number" ? row.lat : null,
      lng: typeof row.lng === "number" ? row.lng : null,
      sourceUrl: row.sourceUrl?.trim() || sources[0]?.uri || null,
      category,
    });
  }
  return places.slice(0, 5);
}

async function searchCategory(
  category: "police" | "traffic",
  lat: number,
  lng: number
): Promise<{ places: ServicePlace[]; sources: SearchSource[] }> {
  const grounded = await generateWithSearch(promptFor(category, lat, lng), 25_000);
  return {
    places: parsePlaces(grounded.text, grounded.sources, category),
    sources: grounded.sources,
  };
}

export async function findNearbyServices(lat: number, lng: number): Promise<NearbyServices> {
  const key = cacheKey(lat, lng);
  const cached = await NearbyCache.findOne({ key, expiresAt: { $gt: new Date() } });
  if (cached && Array.isArray(cached.police) && Array.isArray(cached.traffic)) {
    return {
      police: cached.police,
      traffic: cached.traffic,
      policeSources: cached.policeSources ?? [],
      trafficSources: cached.trafficSources ?? [],
    };
  }

  const result = emptyNearby();
  const [policeResult, trafficResult] = await Promise.allSettled([
    searchCategory("police", lat, lng),
    searchCategory("traffic", lat, lng),
  ]);

  if (policeResult.status === "fulfilled") {
    result.police = policeResult.value.places;
    result.policeSources = policeResult.value.sources;
  }
  if (trafficResult.status === "fulfilled") {
    result.traffic = trafficResult.value.places;
    result.trafficSources = trafficResult.value.sources;
  }

  if (result.police.length > 0 || result.traffic.length > 0) {
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await NearbyCache.findOneAndUpdate({ key }, { key, ...result, expiresAt }, { upsert: true });
  }
  return result;
}
