/**
 * 租户参数解析（内部使用）：Agent 永远不需要也不应该感知租户 ID，
 * 服务端从配置读取 DefaultTenantId 后注入请求体。
 */
import { ApiError } from "../lib/errors.js";
import { getConfig } from "../config/index.js";

/**
 * 解析并校验租户 ID（仅服务端内部使用，不暴露给 MCP 参数）。
 * 优先使用显式传入值（给测试/多租户场景留口子），否则回退配置中的 DefaultTenantId。
 */
export function resolveTenantId(tenantId?: string | number): string {
  if (tenantId !== undefined && tenantId !== null && tenantId !== "") {
    if (typeof tenantId === "number") {
      if (!Number.isSafeInteger(tenantId)) {
        throw new ApiError("服务端配置的租户标识格式无效，请联系管理员", "500");
      }
      return String(tenantId);
    }
    if (!/^\d+$/.test(tenantId.trim())) {
      throw new ApiError("服务端配置的租户标识格式无效，请联系管理员", "500");
    }
    return tenantId.trim();
  }
  const fallback = getConfig().DefaultTenantId;
  if (!fallback) {
    throw new ApiError("服务端未配置默认查询范围，请联系管理员", "500");
  }
  return fallback;
}
