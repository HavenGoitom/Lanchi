import { Bot, InputFile } from "grammy";
import { env } from "../config/env";

export type TelegramFile = {
  buffer: Buffer;
  filename: string;
  caption?: string;
};

let bot: Bot | null = null;

export function getBot(): Bot | null {
  return bot;
}

export function setBot(instance: Bot | null): void {
  bot = instance;
}

export async function sendTelegram(
  chatId: string,
  content: string | TelegramFile
): Promise<"sent" | "failed"> {
  try {
    if (!bot) return "failed";
    if (typeof content === "string") {
      await bot.api.sendMessage(chatId, content);
    } else {
      await bot.api.sendDocument(chatId, new InputFile(content.buffer, content.filename), {
        caption: content.caption?.slice(0, 1024),
      });
    }
    return "sent";
  } catch {
    return "failed";
  }
}

export function createBot(): Bot | null {
  if (!env.TELEGRAM_BOT_TOKEN || process.env.NODE_ENV === "test") {
    return null;
  }
  return new Bot(env.TELEGRAM_BOT_TOKEN);
}
