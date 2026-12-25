/**
 * 公共校验与租户参数处理。
 */
import { ApiError } from "../lib/errors.js";

/**
 * 把租户 ID 统一成「不丢精度的字符串」：
 * - 输入为字符串时原样返回（服务端按 long 解析）；
 * - 输入为数字时，安全范围内直接转字符串；超出安全整数范围说明已被 JS 舍入，需显式报错。
 */
export function normalizeTenantId(tenantId: string | number): string {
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
