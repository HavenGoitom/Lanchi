import bcrypt from "bcrypt";
import { env } from "./config/env";
import { Admin } from "./models/Admin";
import { getSettings } from "./services/settingsService";

export async function ensureSettings(): Promise<void> {
  await getSettings();
}

export async function ensureFirstAdmin(): Promise<void> {
  const count = await Admin.countDocuments();
  if (count > 0) return;
  const passwordHash = await bcrypt.hash(env.FIRST_ADMIN_PASSWORD, 10);
  await Admin.create({ email: env.FIRST_ADMIN_EMAIL.toLowerCase(), passwordHash });
}
