import { startBot } from "./bot";
import { ensureFirstAdmin, ensureSettings } from "./bootstrap";
import { connectDb } from "./config/db";
import { env } from "./config/env";
import app from "./app";

async function main(): Promise<void> {
  await connectDb();
  await ensureSettings();
  await ensureFirstAdmin();
  void startBot();
  app.listen(Number(env.PORT), () => {
    // startup only — no sensitive values
    process.stdout.write(`Lanchi API listening on ${env.PORT}\n`);
  });
}

void main().catch(() => {
  process.exit(1);
});
