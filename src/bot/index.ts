import type { Bot } from "grammy";
import { Keyboard } from "grammy";
import { TelegramContact } from "../models/TelegramContact";
import { TelegramLinkToken } from "../models/TelegramLinkToken";
import { TrustedContact } from "../models/TrustedContact";
import { User } from "../models/User";
import { createBot, setBot } from "../services/telegramService";
import { normalizeEthiopianPhone } from "../utils/phone";

export function registerBotHandlers(bot: Bot): void {
  bot.command("start", async (ctx) => {
    const payload = (ctx.match as string | undefined)?.trim();
    if (!payload) {
      const kb = new Keyboard().requestContact("Share my phone number").resized().oneTime();
      await ctx.reply("Please tap the button to share your phone number so we can match alerts to this chat.", {
        reply_markup: kb,
      });
      return;
    }

    const chatId = String(ctx.chat.id);
    if (payload.startsWith("u_")) {
      const token = payload.slice(2);
      const row = await TelegramLinkToken.findOne({
        prefix: "u",
        token,
        used: false,
        expiresAt: { $gt: new Date() },
      });
      if (!row?.userId) {
        await ctx.reply("This link is invalid or expired.");
        return;
      }
      await User.findByIdAndUpdate(row.userId, { telegramChatId: chatId });
      const user = await User.findById(row.userId);
      if (user?.phone) {
        await TelegramContact.findOneAndUpdate(
          { phone: user.phone },
          { phone: user.phone, chatId, isGroup: false },
          { upsert: true }
        );
      }
      row.used = true;
      await row.save();
      await ctx.reply("Your Lanchi account is linked to this Telegram chat.");
      return;
    }

    if (payload.startsWith("c_")) {
      const token = payload.slice(2);
      const row = await TelegramLinkToken.findOne({
        prefix: "c",
        token,
        used: false,
        expiresAt: { $gt: new Date() },
      });
      if (!row?.contactId) {
        await ctx.reply("This link is invalid or expired.");
        return;
      }
      const contact = await TrustedContact.findByIdAndUpdate(row.contactId, { telegramChatId: chatId }, { new: true });
      if (contact?.phone) {
        await TelegramContact.findOneAndUpdate(
          { phone: contact.phone },
          { phone: contact.phone, chatId, isGroup: false },
          { upsert: true }
        );
      }
      row.used = true;
      await row.save();
      await ctx.reply("You are linked as a trusted contact. You may receive safety alerts.");
      return;
    }

    await ctx.reply("Unknown start link.");
  });

  bot.on("message:contact", async (ctx) => {
    const contact = ctx.message.contact;
    if (contact.user_id && ctx.from && contact.user_id !== ctx.from.id) {
      await ctx.reply("Please share your own phone number.");
      return;
    }
    const phone = normalizeEthiopianPhone(contact.phone_number);
    if (!phone) {
      await ctx.reply("That phone number could not be read. Try again.");
      return;
    }
    const chatId = String(ctx.chat.id);
    await TelegramContact.findOneAndUpdate(
      { phone },
      { phone, chatId, isGroup: false },
      { upsert: true }
    );
    await ctx.reply("Phone number saved. This chat can receive alerts.");
  });

  bot.command("register", async (ctx) => {
    const type = ctx.chat.type;
    if (type !== "group" && type !== "supergroup") {
      await ctx.reply("Use /register in a group where this bot is a member.");
      return;
    }
    const chatId = String(ctx.chat.id);
    await TelegramContact.findOneAndUpdate(
      { chatId },
      { chatId, phone: `group:${chatId}`, isGroup: true },
      { upsert: true }
    );
    await ctx.reply(
      `Group registered. An admin can link a phone to this chat with chatId ${chatId}.`
    );
  });
}

export async function startBot(): Promise<void> {
  const bot = createBot();
  if (!bot) return;
  registerBotHandlers(bot);
  setBot(bot);
  await bot.start({
    onStart: () => {
      /* bot running */
    },
  });
}
