import { env } from "../config/env";

export function buildLink(prefix: "u" | "c", token: string): string {
  const username = env.TELEGRAM_BOT_USERNAME.replace(/^@/, "");
  return `https://t.me/${username}?start=${prefix}_${token}`;
}
