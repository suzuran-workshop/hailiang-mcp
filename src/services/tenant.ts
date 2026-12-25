/**
 * 公共校验与租户参数处理。
 */
import { ApiError } from "../lib/errors.js";
import { getConfig } from "../config/index.js";

/**
 * 把租户 ID 统一成「不丢精度的字符串」：
 * - 输入为字符串时原样返回（服务端按 long 解析）；
 * - 输入为数字时，安全范围内直接转字符串；超出安全整数范围说明已被 JS 舍入，需显式报错；
 * - 未传时回退到配置中的 DefaultTenantId（Agent 无需感知租户号）。
 */
export function normalizeTenantId(tenantId?: string | number): string {
  if (tenantId === undefined || tenantId === null || tenantId === "") {
    const fallback = getConfig().DefaultTenantId;
    if (!fallback) {
      throw new ApiError(
        "tenantId 为空，且服务端未配置 DefaultTenantId；请在 .env.yml 中配置 DefaultTenantId 或显式传入 tenantId",
        "00500017",
      );
    }
    return fallback;
  }
  if (typeof tenantId === "string") {
    if (!/^\d+$/.test(tenantId.trim())) {
      throw new ApiError("租户 ID 必须为数字字符串", "00500017");
    }
    return tenantId.trim();
  }
  if (!Number.isSafeInteger(tenantId)) {
    throw new ApiError(
      'tenantId 超出 JS 安全整数范围，请以字符串形式传入（例如 "7341773060719525888"），避免精度丢失',
      "00500017",
    );
  }
  return String(tenantId);
}
