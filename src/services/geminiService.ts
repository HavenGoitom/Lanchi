import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env";

export class GeminiRateLimitError extends Error {
  constructor() {
    super("AI is busy. Try again shortly.");
    this.name = "GeminiRateLimitError";
  }
}

function client(): GoogleGenAI | null {
  if (!env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
}

export type SearchSource = { title: string; uri: string };

export type GroundedText = { text: string; sources: SearchSource[] };

function readSources(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
    };
  }>;
}): SearchSource[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const sources: SearchSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk.web?.uri;
    if (!uri) continue;
    sources.push({ title: chunk.web?.title ?? "", uri });
  }
  return sources;
}

export function extractJson(text: string): unknown {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = (fence ? fence[1] : text).trim();
  const obj = raw.indexOf("{");
  const arr = raw.indexOf("[");
  let start = -1;
  if (obj === -1) start = arr;
  else if (arr === -1) start = obj;
  else start = Math.min(obj, arr);
  if (start === -1) throw new Error("No JSON in model output");
  const opener = raw[start];
  const closer = opener === "[" ? "]" : "}";
  const end = raw.lastIndexOf(closer);
  if (end < start) throw new Error("No JSON in model output");
  return JSON.parse(raw.slice(start, end + 1)) as unknown;
}

export async function generateWithSearch(
  prompt: string,
  timeoutMs = 25_000
): Promise<GroundedText> {
  const ai = client();
  if (!ai) {
    throw new Error("Gemini is not configured");
  }

  const work = ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Gemini timeout")), timeoutMs);
  });

  try {
    const response = await Promise.race([work, timeout]);
    const text = response.text ?? "";
    if (!text) throw new Error("Empty Gemini response");
    return { text, sources: readSources(response) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("429") || msg.toLowerCase().includes("resource exhausted")) {
      throw new GeminiRateLimitError();
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function generateText(prompt: string, timeoutMs = 60_000): Promise<string> {
  const ai = client();
  if (!ai) {
    throw new Error("Gemini is not configured");
  }

  const work = ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
  });

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Gemini timeout")), timeoutMs);
  });

  try {
    const response = await Promise.race([work, timeout]);
    return response.text ?? "";
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("429") || msg.toLowerCase().includes("resource exhausted")) {
      throw new GeminiRateLimitError();
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
