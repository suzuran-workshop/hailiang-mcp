import { getConfig } from "../config/index.js";
import { ApiError, TransportError } from "../lib/errors.js";
import { getLogger } from "../lib/logger.js";

export interface ApiResponse<T = unknown> {
  success: boolean;
  code?: string;
  message?: string;
  status?: number;
  data?: T;
}

/** 业务校验类错误码（00500900 中除下游异常外的场景）不建议重试。 */
const NON_RETRYABLE_MESSAGES = [
  "远程调用失败",
];

export function isRetryableMessage(message: string): boolean {
  return NON_RETRYABLE_MESSAGES.some((m) => message.includes(m));
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export interface RequestOptions {
  path: string;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  method?: "GET" | "POST";
  retries?: number;
}

export class OpenApiClient {
  private token: string | null = null;
  private tokenExpiresAt = 0;
  private tokenPromise: Promise<string> | null = null;

  constructor(private readonly baseURL?: string) {}

  private getBaseURL(): string {
    return (this.baseURL ?? getConfig().GatewayBaseURL).replace(/\/+$/, "");
  }

  private getTokenURL(): string {
    const cfg = getConfig();
    return cfg.TokenURL ?? `${this.getBaseURL()}/open-api/auth/token`;
  }

  private async fetchToken(): Promise<string> {
    const cfg = getConfig();
    const res = await fetch(this.getTokenURL(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appKey: cfg.AppKey, appSecret: cfg.AppSecret }),
    });
    const text = await res.text();
    if (!res.ok) {
      throw new TransportError(`令牌获取失败（HTTP ${res.status}）: ${text.slice(0, 300)}`);
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new TransportError(`令牌响应不是合法 JSON: ${text.slice(0, 300)}`);
    }
    const data = (parsed["data"] ?? parsed) as Record<string, unknown>;
    const token = data["accessToken"] ?? data["token"] ?? data["access_token"];
    if (typeof token !== "string" || !token) {
      throw new TransportError("令牌响应中未找到 accessToken/token");
    }
    const expiresIn = Number(data["expiresIn"] ?? data["expires_in"] ?? 7200);
    this.token = token;
    this.tokenExpiresAt = Date.now() + Math.max(60, expiresIn - 300) * 1000;
    return token;
  }

  private async getAccessToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiresAt) return this.token;
    if (!this.tokenPromise) {
      this.tokenPromise = this.fetchToken().finally(() => {
        this.tokenPromise = null;
      });
    }
    return this.tokenPromise;
  }

  private async authHeaders(): Promise<Record<string, string>> {
    const cfg = getConfig();
    if (cfg.AuthMode === "header") {
      return { "X-App-Key": cfg.AppKey, "X-App-Secret": cfg.AppSecret };
    }
    return { Authorization: `Bearer ${await this.getAccessToken()}` };
  }

  async request<T = unknown>(opts: RequestOptions): Promise<ApiResponse<T>> {
    const logger = getLogger();
    const maxAttempts = Math.max(1, opts.retries ?? 2);
    const url = opts.path.startsWith("http") ? opts.path : `${this.getBaseURL()}${opts.path}`;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          ...(await this.authHeaders()),
          ...opts.headers,
        };
        const res = await fetch(url, {
          method: opts.method ?? "POST",
          headers,
          body: opts.method === "GET" ? undefined : JSON.stringify(opts.body ?? {}),
        });
        const text = await res.text();
        if (!res.ok) {
          const err = new TransportError(`HTTP ${res.status}: ${text.slice(0, 300)}`);
          if (attempt < maxAttempts) {
            logger.warn({ attempt, url, status: res.status }, "Retrying HTTP error");
            await sleep(300 * attempt);
            continue;
          }
          throw err;
        }

        let parsed: ApiResponse<T>;
        try {
          parsed = JSON.parse(text) as ApiResponse<T>;
        } catch {
          throw new TransportError(`响应不是合法 JSON: ${text.slice(0, 300)}`);
        }

        // 部分老接口使用 status 而非 code，统一以 success / code 判定
        const success = parsed.success === true || (parsed.success === undefined && parsed.status === 200);
        if (!success && parsed.success !== undefined) {
          if (parsed.code && parsed.code !== "0") {
            throw new ApiError(parsed.message ?? "业务请求失败", parsed.code, false);
          }
          throw new ApiError(parsed.message ?? "业务请求失败", parsed.code, false);
        }

        return parsed;
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.retryable && attempt < maxAttempts) {
            logger.warn({ attempt, url, message: err.message }, "Retrying business error");
            await sleep(300 * attempt);
            continue;
          }
          throw err;
        }
        if (attempt < maxAttempts) {
          logger.warn({ attempt, url, err }, "Retrying transport error");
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
