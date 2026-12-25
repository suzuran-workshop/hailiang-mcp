import { ApiError } from "../lib/errors.js";
import { isRetryableMessage, sanitizeMessage } from "../clients/open-api-client.js";
import { chunkArray, dedupeStrings, parseTime, splitTimeRanges } from "../lib/time.js";

/**
 * 把接口返回的 message 转换为带可重试标志的 ApiError。
 * 对外错误信息中不得出现「租户」概念（Agent 不应感知），做统一脱敏。
 */
export function businessError(message: string, code?: string): ApiError {
  const retryable = message.includes("远程调用失败") || isRetryableMessage(message);
  const sanitized = message
    .replace(/未查询到租户或班级/g, "未查询到对应班级或学生数据")
    .replace(/租户\s*id\s*不能为空/gi, "查询范围未配置");
  return new ApiError(sanitized, code, retryable);
}

export interface ClassQueryInput {
  tenantId: string;
  dingdingClassIds: string[];
  startTime: string;
  endTime: string;
}

/** 校验并展开班级排行榜/明细的公共查询条件：时间按半年+学年拆分，班级按 10 个分批。 */
export function expandClassQueries(input: ClassQueryInput): Array<{
  tenantId: string;
  dingdingClassIds: string[];
  startTime: string;
  endTime: string;
}> {
  const ids = dedupeStrings(input.dingdingClassIds);
  if (ids.length === 0) throw new ApiError("班级id集合不能为空", "00500017");
  if (ids.length > 10) {
    // 单次请求最多 10 个，网关自动分批
  }
  const start = parseTime(input.startTime, "start");
  const end = parseTime(input.endTime, "end");
  const ranges = splitTimeRanges(start, end);
  const idChunks = chunkArray(ids, 10);
  const queries: Array<{
    tenantId: string;
    dingdingClassIds: string[];
    startTime: string;
    endTime: string;
  }> = [];
  for (const range of ranges) {
    for (const chunk of idChunks) {
      queries.push({ tenantId: input.tenantId, dingdingClassIds: chunk, ...range });
    }
  }
  return queries;
}

export function validateStudentIds(ids: string[]): string[] {
  const unique = dedupeStrings(ids);
  if (unique.length === 0) throw new ApiError("学生id集合不能为空", "00500017");
  if (unique.length > 50) throw new ApiError("学生id不能超过50个", "00500900");
  return unique;
}

export function validateClassIds(ids: string[]): string[] {
  const unique = dedupeStrings(ids);
  if (unique.length === 0) throw new ApiError("班级id集合不能为空", "00500017");
  if (unique.length > 10) throw new ApiError("班级id不能超过10个", "00500900");
  return unique;
}

export function normalizeDateRange(startTime: string, endTime: string): { startTime: string; endTime: string } {
  const start = parseTime(startTime, "start");
  const end = parseTime(endTime, "end");
  if (start.year * 1e4 + start.month * 1e2 + start.day > end.year * 1e4 + end.month * 1e2 + end.day) {
    throw new ApiError("开始时间不能晚于结束时间", "00500900");
  }
  return { startTime: startTime.trim(), endTime: endTime.trim() };
}
