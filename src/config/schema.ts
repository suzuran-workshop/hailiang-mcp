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
  AppKey: z.string().min(1).describe("开放平台分配的 appKey"),
  AppSecret: z.string().min(1).describe("开放平台分配的 appSecret"),
  AuthMode: z.enum(["token", "header"]).default("token")
    .describe("token: 换取令牌后 Bearer 传递；header: 直接传 X-App-Key / X-App-Secret"),
  TokenURL: z.string().url().optional()
    .describe("自定义令牌获取地址（默认基于 GatewayBaseURL 推导）"),
  LogLevel: LogLevelSchema,
});

export type Config = z.infer<typeof ConfigSchema>;
