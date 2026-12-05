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
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  SOS_DELIVERY_MODE: z.enum(["test", "real"]).default("test"),
  TEST_RECIPIENT_PHONE: z.string().default("0938532839"),
  PUBLIC_BASE_URL: z.string().default("http://localhost:4000"),
  FIRST_ADMIN_EMAIL: z.string().email(),
  FIRST_ADMIN_PASSWORD: z.string().min(6),
  ACCESS_TOKEN_TTL: z.string().default("2h"),
  REFRESH_TOKEN_TTL_DAYS: z.string().default("3650"),
  AUTH_COOKIE_NAME: z.string().default("lanchy_refresh"),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  COOKIE_SECURE: z.string().optional(),
  WEB_ORIGIN: z.string().optional().default(""),
});

export const env = envSchema.parse(process.env);
