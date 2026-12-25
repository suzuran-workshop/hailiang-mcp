import { API_PATHS } from "../clients/evaluate-client.js";
import type { EvaluateClient } from "../clients/evaluate-client.js";
import type { ClassCompareData, ClassCompareItem, ClassScoreDetailData, ClassScoreDetailItem } from "../clients/types.js";
import { ApiError } from "../lib/errors.js";
import { expandClassQueries, businessError } from "./validation.js";
import { normalizeTenantId } from "./tenant.js";

export interface ClassCompareInput {
  /** 租户 ID；省略时使用服务端配置的 DefaultTenantId。 */
  tenantId?: string;
  dingdingClassIds: string[];
  startTime: string;
  endTime: string;
}

export interface ClassScoreDetailInput extends ClassCompareInput {
  pageNum?: number;
  pageSize?: number;
  maxPages?: number;
}

export interface ClassCompareResult {
  startTime: string;
  endTime: string;
  classList: ClassCompareItem[];
  _meta?: { requests: number };
}

export interface ClassScoreDetailResult {
  total: number;
  pageNum: number;
  pageSize: number;
  list: ClassScoreDetailItem[];
  _meta?: { requests: number; truncated: boolean };
}

export class ClassEvaluateService {
  constructor(private readonly client: EvaluateClient) {}

  /** 班级排行榜：自动拆分时间跨度与班级批次，按请求班级顺序合并。 */
  async listClassCompare(input: ClassCompareInput): Promise<ClassCompareResult> {
    const queries = expandClassQueries({
      tenantId: normalizeTenantId(input.tenantId),
      dingdingClassIds: input.dingdingClassIds,
      startTime: input.startTime,
      endTime: input.endTime,
    });
    const byClassId = new Map<string, ClassCompareItem>();
    let startTime = input.startTime;
    let endTime = input.endTime;

    for (const q of queries) {
      const res = await this.client.post<ClassCompareData>(API_PATHS.listClassCompare, {
        tenantId: q.tenantId,
        dingdingClassIds: q.dingdingClassIds,
        startTime: q.startTime,
        endTime: q.endTime,
      });
      if (!res.success) throw businessError(res.message ?? "请求失败", res.code);
      const data = res.data;
      if (data) {
        startTime = data.startTime ?? startTime;
        endTime = data.endTime ?? endTime;
        for (const item of data.classList ?? []) {
          byClassId.set(item.dingdingClassId, item);
        }
      }
    }

    // 按请求的班级顺序输出（去重）
    const ordered = [...new Set(input.dingdingClassIds)]
      .map((id) => byClassId.get(id))
      .filter((x): x is ClassCompareItem => x !== undefined);
    // 兜底：服务端返回了请求外的班级
    for (const [id, item] of byClassId) {
      if (!new Set(input.dingdingClassIds).has(id)) ordered.push(item);
    }

    return {
      startTime,
      endTime,
      classList: ordered,
      ...(queries.length > 1 ? { _meta: { requests: queries.length } } : {}),
    };
  }

  /** 班级加减分明细：多班级全局分页，按时间 × 班级批次自动翻页取全。 */
  async pageClassScoreDetail(input: ClassScoreDetailInput): Promise<ClassScoreDetailResult> {
    const pageSize = Math.min(500, Math.max(1, input.pageSize ?? 100));
    const startPage = Math.max(1, input.pageNum ?? 1);
    const maxPages = Math.max(1, input.maxPages ?? 100);
    const queries = expandClassQueries({
      tenantId: normalizeTenantId(input.tenantId),
      dingdingClassIds: input.dingdingClassIds,
      startTime: input.startTime,
      endTime: input.endTime,
    });

    const all: ClassScoreDetailItem[] = [];
    let total = 0;
    let requests = 0;
    let truncated = false;

    for (const q of queries) {
      // 单次查询内部可能有多个班级，因此按全局页码持续翻页直至取满 total
      let pageNum = startPage;
      let segmentTotal: number | null = null;
      let exhausted = false;
      while (requests < maxPages && !exhausted) {
        const res = await this.client.post<ClassScoreDetailData>(API_PATHS.pageClassScoreDetail, {
          tenantId: q.tenantId,
          dingdingClassIds: q.dingdingClassIds,
          startTime: q.startTime,
          endTime: q.endTime,
          pageNum,
          pageSize,
        });
        requests++;
        if (!res.success) throw businessError(res.message ?? "请求失败", res.code);
        const data = res.data;
        if (!data) break;
        segmentTotal = data.total ?? 0;
        if (pageNum === startPage) total += segmentTotal;
        const list = data.list ?? [];
        all.push(...list);
        if (list.length < pageSize || pageNum * pageSize >= segmentTotal) {
          exhausted = true;
        } else {
          pageNum++;
        }
      }
      if (!exhausted) truncated = true;
    }

    if (truncated) {
      throw new ApiError(`明细条数过多，超过最大翻页上限（${maxPages} 页），请缩小时间范围或班级数`, "00500900");
    }

    all.sort((a, b) => {
      if (a.checkDate !== b.checkDate) return a.checkDate < b.checkDate ? 1 : -1;
      return 0;
    });

    return {
      total,
      pageNum: startPage,
      pageSize,
      list: all,
      ...(queries.length > 1 ? { _meta: { requests, truncated } } : {}),
    };
  }
}
