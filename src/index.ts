#!/usr/bin/env node

import { loadConfig } from "./config/index.js";
import { createLogger } from "./lib/logger.js";
import { startHttpServer } from "./server.js";

const DEFAULT_PORT = 11410;

async function main(): Promise<void> {
  const config = loadConfig();
  createLogger(config.LogLevel);
  await startHttpServer(Number(process.env["HAILIANG_PORT"] ?? DEFAULT_PORT));
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
