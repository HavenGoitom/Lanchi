import dotenv from "dotenv";
import { z } from "zod";

if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

const envSchema = z.object({
  NODE_ENV: z.string().optional(),
  PORT: z.string().default("4000"),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(8),
  ADMIN_JWT_SECRET: z.string().min(8),
  ENCRYPTION_KEY: z.string().min(16),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  TELEGRAM_BOT_TOKEN: z.string().optional().default(""),
  TELEGRAM_BOT_USERNAME: z.string().optional().default(""),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().default("gemini-2.0-flash"),
  PUBLIC_BASE_URL: z.string().default("http://localhost:4000"),
  FIRST_ADMIN_EMAIL: z.string().email(),
  FIRST_ADMIN_PASSWORD: z.string().min(6),
});

export const env = envSchema.parse(process.env);
