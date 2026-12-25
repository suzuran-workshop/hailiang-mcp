import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import yaml from "js-yaml";
import { ConfigSchema, type Config } from "./schema.js";
import { ConfigError } from "../lib/errors.js";

let _config: Config | null = null;

function findConfigPath(): string {
  return process.env["HAILIANG_CONFIG_PATH"] ?? resolve(process.cwd(), ".env.yml");
}

function envOverrides(): Record<string, unknown> {
  const overrides: Record<string, unknown> = {};
  const map: Record<string, string | undefined> = {
    GatewayBaseURL: process.env["HAILIANG_GATEWAY_BASE_URL"],
    ApiPrefix: process.env["HAILIANG_API_PREFIX"],
    AppId: process.env["HAILIANG_APP_ID"],
    AppSecret: process.env["HAILIANG_APP_SECRET"],
    DefaultTenantId: process.env["HAILIANG_DEFAULT_TENANT_ID"],
    TokenURL: process.env["HAILIANG_TOKEN_URL"],
    RefreshURL: process.env["HAILIANG_REFRESH_URL"],
    SignType: process.env["HAILIANG_SIGN_TYPE"],
    LogLevel: process.env["HAILIANG_LOG_LEVEL"],
  };
  for (const [key, value] of Object.entries(map)) {
    if (value) overrides[key] = value;
  }
  return overrides;
}

export function loadConfig(): Config {
  if (_config) return _config;

  const configPath = findConfigPath();
  let raw: unknown = {};
  try {
    raw = yaml.load(readFileSync(configPath, "utf-8")) ?? {};
  } catch (err) {
    if (!process.env["HAILIANG_APP_ID"] || !process.env["HAILIANG_APP_SECRET"]) {
      throw new ConfigError(
        `Cannot load ${configPath}: ${err instanceof Error ? err.message : String(err)}. ` +
          "Copy .env.yml.example to .env.yml and fill in your credentials.",
      );
    }
  }

  const result = ConfigSchema.safeParse({ ...(raw as object), ...envOverrides() });
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new ConfigError(`Invalid .env.yml configuration:\n${issues}`);
  }

  _config = Object.freeze(result.data);
  return _config;
}

export function getConfig(): Config {
  if (!_config) throw new ConfigError("Config not loaded. Call loadConfig() first.");
  return _config;
}

export function resetConfig(): void {
  _config = null;
}
