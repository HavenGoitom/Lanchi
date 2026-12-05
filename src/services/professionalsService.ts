import { z } from "zod";
import { ProfessionalItem, ProfessionalsCache } from "../models/ProfessionalsCache";
import { AppError } from "../utils/errors";
import { normalizeEthiopianPhone } from "../utils/phone";
import { extractJson, GeminiRateLimitError, generateWithSearch } from "./geminiService";
import { LANGUAGE_LABELS, type Language } from "../utils/language";

const itemSchema = z.object({
  name: z.string(),
  type: z.string(),
  phone: z.string(),
  address: z.string().optional().default(""),
  subCity: z.string().optional().default(""),
  sourceUrl: z.string().optional().default(""),
});

function cacheKey(query: string | undefined, language: Language): string {
  return `${language}:${(query?.trim().toLowerCase() || "default").slice(0, 120)}`;
}

export async function searchProfessionals(
  query?: string,
  language: Language = "english"
): Promise<ProfessionalItem[]> {
  const key = cacheKey(query, language);
  const cached = await ProfessionalsCache.findOne({ key, expiresAt: { $gt: new Date() } });
  if (cached) return cached.items as ProfessionalItem[];

  const extra = query?.trim() ? ` Extra user request: ${query.trim()}.` : "";
  const requestedLanguage = LANGUAGE_LABELS[language];
  const prompt = `You find mental health professionals in Addis Ababa, Ethiopia. Use Google Search. Return only psychologists and psychiatrists with a phone number found on a real page. Prefer the most recently updated sources. Respond ONLY with JSON [{name,type,phone,address,subCity,sourceUrl}]. Never invent a number. If unsure, omit it. Keep names, phone numbers, and source URLs as found; write descriptive address and subCity text in ${requestedLanguage}.${extra}`;

  try {
    const grounded = await generateWithSearch(prompt, 25_000);
    const parsed = z.array(itemSchema).parse(extractJson(grounded.text));
    const items: ProfessionalItem[] = [];
    for (const row of parsed) {
      const phone = normalizeEthiopianPhone(row.phone);
      if (!phone) continue;
      const kind = row.type.toLowerCase();
      if (!kind.includes("psycholog") && !kind.includes("psychiatr")) continue;
      items.push({
        name: row.name,
        type: row.type,
        phone,
        address: row.address,
        subCity: row.subCity,
        sourceUrl: row.sourceUrl,
      });
    }
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await ProfessionalsCache.findOneAndUpdate(
      { key },
      { key, items, expiresAt },
      { upsert: true }
    );
    return items;
  } catch (err) {
    const stale = await ProfessionalsCache.findOne({ key });
    if (stale) return stale.items as ProfessionalItem[];
    if (err instanceof GeminiRateLimitError) {
      throw new AppError(429, "AI_BUSY", "AI is busy. Try again shortly.");
    }
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "Could not look up professionals right now. Try again later."
    );
  }
}
