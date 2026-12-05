import { z } from "zod";

export const languageSchema = z.enum(["amharic", "english"]);
export type Language = z.infer<typeof languageSchema>;
