import { createHash, createHmac, randomBytes } from "node:crypto";
import { getConfig } from "../config/index.js";
import { ApiError, TransportError } from "../lib/errors.js";
import { getLogger } from "../lib/logger.js";
import { parseJsonPreservingBigInt } from "../lib/json.js";

export interface ApiResponse<T = unknown> {
  success: boolean;
  code?: string;
  message?: string;
  status?: number;
  data?: T;
}

export function isRetryableMessage(message: string): boolean {
  return message.includes("远程调用失败");
}

/** 对外错误信息不得暴露租户概念（Agent 不应感知）。 */
export function sanitizeMessage(message: string): string {
  return message
    .replace(/未查询到租户或班级/g, "未查询到对应班级或学生数据")
    .replace(/租户s*ids*不能为空/gi, "查询范围未配置");
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** 签名用随机串：8 位，仅英文字母和数字（网关 x-auth-sign-noncestr 约束）。 */
function signNonce(): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(8);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

function sortedConcat(params: Record<string, string>): string {
  return Object.keys(params).sort()
    .filter((k) => params[k])
    .map((k) => `${k}${params[k]}`)
    .join("");
}

function hex(bytes: Uint8Array | Buffer): string {
  return Buffer.from(bytes).toString("hex");
}

/** 海亮开放平台签名：HLOP-SHA256-Hmac（HMAC-SHA256）或 HLOP-SHA256（追加 secret 后 SHA-256）。 */
export function signRequest(params: Record<string, string>, secret: string, type: string): string {
  const payload = sortedConcat(params);
  if (type === "HLOP-SHA256") {
    return hex(createHash("sha256").update(payload + secret, "utf8").digest());
  }
  return hex(createHmac("sha256", secret).update(payload, "utf8").digest());
}

export interface RequestOptions {
  path: string;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  method?: "GET" | "POST";
  retries?: number;
}

export class OpenApiClient {
  private token = "";
  private refreshTokenValue = "";
  private tokenExpiresAt = 0;
  private tokenPromise: Promise<string> | null = null;

  constructor(private readonly baseURL?: string) {}

  private getBaseURL(): string {
    return (this.baseURL ?? getConfig().GatewayBaseURL).replace(/\/+$/, "");
  }

  /** OAuth2 client_credentials 获取 access_token（GET，query 参数）。 */
  private async fetchToken(): Promise<string> {
    const cfg = getConfig();
    const params = new URLSearchParams({
      client_id: cfg.AppId,
      client_secret: cfg.AppSecret,
      grant_type: "hailiang_client_credentials",
    });
    const res = await fetch(`${cfg.TokenURL}?${params.toString()}`);
    const text = await res.text();
    if (!res.ok) {
      throw new TransportError(`令牌获取失败（HTTP ${res.status}）: ${text.slice(0, 300)}`);
    }
    let parsed: { success?: boolean; code?: string; message?: string; data?: Record<string, unknown> };
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new TransportError(`令牌响应不是合法 JSON: ${text.slice(0, 300)}`);
    }
    if (parsed.success === false || (parsed.code !== undefined && parsed.code !== "0")) {
      throw new ApiError(parsed.message ?? "令牌获取失败", parsed.code, false);
    }
    const data = parsed.data ?? {};
    const token = data["access_token"];
    if (typeof token !== "string" || !token) {
      throw new TransportError("令牌响应中未找到 access_token");
    }
    const expiresIn = Number(data["expires_in"] ?? 7200);
    this.token = token;
    if (typeof data["refresh_token"] === "string") this.refreshTokenValue = data["refresh_token"];
    this.tokenExpiresAt = Date.now() + Math.max(60, expiresIn - 300) * 1000;
    return token;
  }

  private async refreshToken(): Promise<string> {
    const cfg = getConfig();
    if (!this.refreshTokenValue) return this.fetchToken();
    const params = new URLSearchParams({
      client_id: cfg.AppId,
      client_secret: cfg.AppSecret,
      grant_type: "refresh_token",
      refresh_token: this.refreshTokenValue,
    });
    const res = await fetch(`${cfg.RefreshURL}?${params.toString()}`);
    const text = await res.text();
    if (!res.ok) return this.fetchToken();
    try {
      const parsed = JSON.parse(text) as { code?: string; data?: Record<string, unknown> };
      const token = parsed.data?.["access_token"];
      if (typeof token === "string" && token) {
        const expiresIn = Number(parsed.data?.["expires_in"] ?? 7200);
        this.token = token;
        if (typeof parsed.data?.["refresh_token"] === "string") {
          this.refreshTokenValue = parsed.data["refresh_token"] as string;
        }
        this.tokenExpiresAt = Date.now() + Math.max(60, expiresIn - 300) * 1000;
        return token;
      }
    } catch {
      // fall through to full fetch
    }
    return this.fetchToken();
  }

  async getAccessToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiresAt) return this.token;
    if (!this.tokenPromise) {
      this.tokenPromise = this.refreshToken().finally(() => {
        this.tokenPromise = null;
      });
    }
    return this.tokenPromise;
  }

  /**
   * 构造网关要求的 x-auth-* 签名头。
   * 参与签名集合：x-auth-appId / x-auth-sign-type / x-auth-sign-timestamp /
   * x-auth-sign-noncestr / x-auth-sign-path / x-auth-content-md5（body 存在时）。
   */
  private async buildAuthHeaders(
    url: URL,
    bodyText: string,
  ): Promise<Record<string, string>> {
    const cfg = getConfig();
    const token = await this.getAccessToken();
    const timestamp = String(Date.now());
    const nonce = signNonce();
    const path = url.pathname;
    const contentMd5 = bodyText ? hex(createHash("sha256").update(bodyText, "utf8").digest()) : "";

    const signParams: Record<string, string> = {
      "x-auth-appId": cfg.AppId,
      "x-auth-sign-type": cfg.SignType,
      "x-auth-sign-timestamp": timestamp,
      "x-auth-sign-noncestr": nonce,
      "x-auth-sign-path": path,
    };
    if (contentMd5) signParams["x-auth-content-md5"] = contentMd5;

    const sign = signRequest(signParams, cfg.AppSecret, cfg.SignType);
    return {
      "x-auth-token": token,
      "x-auth-appId": cfg.AppId,
      "x-auth-sign-type": cfg.SignType,
      "x-auth-sign-timestamp": timestamp,
      "x-auth-sign-noncestr": nonce,
      "x-auth-sign-path": path,
      ...(contentMd5 ? { "x-auth-content-md5": contentMd5 } : {}),
      "x-auth-sign": sign,
    };
  }

  async request<T = unknown>(opts: RequestOptions): Promise<ApiResponse<T>> {
    const logger = getLogger();
    const maxAttempts = Math.max(1, opts.retries ?? 2);
    const fullUrl = opts.path.startsWith("http")
      ? opts.path
      : `${this.getBaseURL()}${getConfig().ApiPrefix}${opts.path}`;
    const bodyText = opts.method === "GET" ? "" : JSON.stringify(opts.body ?? {});

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const url = new URL(fullUrl);
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          ...(await this.buildAuthHeaders(url, bodyText)),
          ...opts.headers,
        };
        const res = await fetch(fullUrl, {
          method: opts.method ?? "POST",
          headers,
          body: opts.method === "GET" ? undefined : bodyText,
        });
        const text = await res.text();
        if (!res.ok) {
          const err = new TransportError(`HTTP ${res.status}: ${text.slice(0, 300)}`);
          if (attempt < maxAttempts) {
            logger.warn({ attempt, url: fullUrl, status: res.status }, "Retrying HTTP error");
            await sleep(300 * attempt);
            continue;
          }
          throw err;
        }

        let parsed: ApiResponse<T>;
        try {
          parsed = parseJsonPreservingBigInt(text) as ApiResponse<T>;
        } catch {
          throw new TransportError(`响应不是合法 JSON: ${text.slice(0, 300)}`);
        }

        if (parsed.success === false || (parsed.code !== undefined && parsed.code !== "0")) {
          const message = sanitizeMessage(parsed.message ?? "业务请求失败");
          const retryable = isRetryableMessage(message);
          // 网关鉴权类错误（10008）通常是令牌失效，强制刷新令牌后重试一次
          if (parsed.code === "10008" && attempt < maxAttempts) {
            logger.warn({ attempt, message }, "Gateway auth failed, refreshing token");
            this.token = "";
            this.tokenExpiresAt = 0;
            this.refreshTokenValue = "";
            await sleep(200);
            continue;
          }
          const err = new ApiError(message, parsed.code, retryable);
          if (retryable && attempt < maxAttempts) {
            logger.warn({ attempt, message }, "Retrying business error");
            await sleep(300 * attempt);
            continue;
          }
          throw err;
        }

        return parsed;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        if (attempt < maxAttempts) {
          logger.warn({ attempt, url: fullUrl, err }, "Retrying transport error");
          await sleep(300 * attempt);
          continue;
        }
        throw err instanceof TransportError
          ? err
          : new TransportError(err instanceof Error ? err.message : String(err));
      }
    }

    throw new TransportError("请求失败");
  }
}
