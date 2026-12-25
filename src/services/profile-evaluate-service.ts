import { API_PATHS } from "../clients/evaluate-client.js";
import type { EvaluateClient } from "../clients/evaluate-client.js";
import type {
  BehaviourRecord,
  HonorRecord,
  RankItem,
  StudentEvaluateStatisticsItem,
  TeacherEvaluateStatisticsItem,
} from "../clients/types.js";
import { businessError, normalizeDateRange, validateClassIds, validateStudentIds } from "./validation.js";
import { normalizeTenantId } from "./tenant.js";

export interface TenantInput {
  /** 租户 ID：字符串或数字；省略时使用服务端配置的 DefaultTenantId。 */
  tenantId?: string | number;
}

export interface StudentIdsRangeInput extends TenantInput {
  dingdingStudentIds: string[];
  startTime: string;
  endTime: string;
}

export interface ClassIdsRangeInput extends TenantInput {
  dingdingClassIds: string[];
  startTime: string;
  endTime: string;
}

export interface RankInput extends TenantInput {
  dingdingClassIds: string[];
  displayType: 1 | 2 | 11;
}

export class ProfileEvaluateService {
  constructor(private readonly client: EvaluateClient) {}

  async listBehaviour(input: StudentIdsRangeInput): Promise<BehaviourRecord[]> {
    return this.queryArray<BehaviourRecord>(API_PATHS.listBehaviour, {
      tenantId: normalizeTenantId(input.tenantId),
      dingdingStudentIds: validateStudentIds(input.dingdingStudentIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listHonor(input: StudentIdsRangeInput): Promise<HonorRecord[]> {
    return this.queryArray<HonorRecord>(API_PATHS.listHonor, {
      tenantId: normalizeTenantId(input.tenantId),
      dingdingStudentIds: validateStudentIds(input.dingdingStudentIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listRank(input: RankInput): Promise<RankItem[]> {
    return this.queryArray<RankItem>(API_PATHS.listRank, {
      tenantId: normalizeTenantId(input.tenantId),
      dingdingClassIds: validateClassIds(input.dingdingClassIds),
      displayType: input.displayType,
    });
  }

  async listTeacherEvaluateStatistics(input: ClassIdsRangeInput): Promise<TeacherEvaluateStatisticsItem[]> {
    return this.queryArray<TeacherEvaluateStatisticsItem>(API_PATHS.listTeacherEvaluateStatistics, {
      tenantId: normalizeTenantId(input.tenantId),
      dingdingClassIds: validateClassIds(input.dingdingClassIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listStudentEvaluateStatistics(input: ClassIdsRangeInput): Promise<StudentEvaluateStatisticsItem[]> {
    return this.queryArray<StudentEvaluateStatisticsItem>(API_PATHS.listStudentEvaluateStatistics, {
      tenantId: normalizeTenantId(input.tenantId),
      dingdingClassIds: validateClassIds(input.dingdingClassIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  private async queryArray<T>(path: string, body: Record<string, unknown>): Promise<T[]> {
    const res = await this.client.post<T[]>(path, body);
    if (!res.success) throw businessError(res.message ?? "请求失败", res.code);
    return Array.isArray(res.data) ? res.data : [];
  }
}
