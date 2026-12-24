import { z } from "zod";

export const LogLevelSchema = z
  .enum(["trace", "debug", "info", "warn", "error", "silent"])
  .default("info");

export const ConfigSchema = z.object({
  GatewayBaseURL: z
    .string()
    .url()
    .default("https://openapi.hailiangedu.com")
    .describe("开放平台网关地址"),
  /** openapi.hailiangedu.com 与 openapi.hailiangtech.cn 的网关域名/接口前缀不同。 */
  ApiPrefix: z
    .string()
    .default("/evaluate-gateway/evaluate-core")
    .describe("业务接口统一前缀（默认 evaluate-gateway/evaluate-core）"),
  AppId: z.string().min(1).describe("开放平台应用 AppId（x-auth-appId）"),
  AppSecret: z.string().min(1).describe("开放平台应用密钥"),
  TokenURL: z
    .string()
    .url()
    .default("https://openapi.hailiangtech.cn/api/oauth2/access_token")
    .describe("OAuth2 获取 access_token 地址"),
  RefreshURL: z
    .string()
    .url()
    .default("https://openapi.hailiangtech.cn/api/oauth2/refresh_token")
    .describe("OAuth2 刷新 access_token 地址"),
  SignType: z
    .enum(["HLOP-SHA256-Hmac", "HLOP-SHA256"])
    .default("HLOP-SHA256-Hmac")
    .describe("网关签名算法"),
  LogLevel: LogLevelSchema,
});

export type Config = z.infer<typeof ConfigSchema>;
