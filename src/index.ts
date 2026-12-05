import { startBot } from "./bot";
import { ensureFirstAdmin, ensureSettings } from "./bootstrap";
import { connectDb } from "./config/db";
import { env } from "./config/env";
import app from "./app";

async function main(): Promise<void> {
  await connectDb();
  await ensureSettings();
  await ensureFirstAdmin();
  void startBot().catch((error) => {
    // A duplicate bot instance (Telegram 409) or transient API error must not take down the API server.
    process.stderr.write(`Telegram bot not started: ${error instanceof Error ? error.message : "unknown error"}\n`);
  });
  app.listen(Number(env.PORT), () => {
    // startup only — no sensitive values
    process.stdout.write(`Lanchi API listening on ${env.PORT}\n`);
  });
}

void main().catch(() => {
  process.exit(1);
});
