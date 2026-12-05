import bcrypt from "bcrypt";
import { connectDb, disconnectDb } from "../config/db";
import { env } from "../config/env";
import { Admin } from "../models/Admin";
import { AppSettings } from "../models/AppSettings";
import { ResearchPaper } from "../models/ResearchPaper";
import { TelegramContact } from "../models/TelegramContact";
import { User } from "../models/User";
import { ensureFacilitiesSeeded } from "../services/mentalHealthService";
import { encryptText, sha256Hex } from "../utils/crypto";
import { requirePhone } from "../utils/phone";

async function seed(): Promise<void> {
  await connectDb();
  if ((await Admin.countDocuments()) === 0) {
    await Admin.create({
      email: env.FIRST_ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(env.FIRST_ADMIN_PASSWORD, 10),
    });
  }
  if ((await AppSettings.countDocuments()) === 0) {
    await AppSettings.create({});
  }
  const demoPhone = requirePhone("0911223344");
  if (!(await User.findOne({ phone: demoPhone }))) {
    const fayda = "FAYDA-DEMO-0001";
    const enc = encryptText(fayda);
    await User.create({
      name: "Demo User",
      phone: demoPhone,
      faydaCiphertext: enc.ciphertext,
      faydaIv: enc.iv,
      faydaTag: enc.tag,
      faydaHash: sha256Hex(fayda),
      passwordHash: await bcrypt.hash("DemoPass1", 10),
      telegramChatId: "demo-chat",
    });
  }
  const testPhone = requirePhone("0938532839");
  await TelegramContact.findOneAndUpdate(
    { phone: testPhone },
    { phone: testPhone, chatId: "test-recipient-chat", isGroup: false },
    { upsert: true }
  );
  if ((await ResearchPaper.countDocuments()) === 0) {
    await ResearchPaper.create({
      title: "Seed notes on GBV in Ethiopia",
      text: "Gender-based violence includes physical, sexual, emotional, economic and digital harm. Survivors are never at fault. Isolation, coercive control, and financial restriction are common warning signs. Shame and stigma should be met with belief and practical safety support.",
    });
  }
  const facilities = await ensureFacilitiesSeeded();
  process.stdout.write(`Seed complete. Mental health facilities inserted: ${facilities}.\n`);
  await disconnectDb();
}

void seed().catch(async () => {
  await disconnectDb();
  process.exit(1);
});
