import { z } from "zod";

export const languageSchema = z.enum(["amharic", "english", "oromo", "tigrinya", "somali", "afar"]);
export type Language = z.infer<typeof languageSchema>;

// Human-readable language names used when instructing the AI to respond in a given language.
export const LANGUAGE_LABELS: Record<Language, string> = {
  english: "English",
  amharic: "Amharic (አማርኛ)",
  oromo: "Afaan Oromoo",
  tigrinya: "Tigrinya (ትግርኛ)",
  somali: "Somali (Soomaali)",
  afar: "Afar (Qafar)",
};
