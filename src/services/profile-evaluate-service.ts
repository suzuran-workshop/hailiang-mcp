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

export interface StudentIdsRangeInput {
  dingdingStudentIds: string[];
  startTime: string;
  endTime: string;
}

export interface ClassIdsRangeInput {
  dingdingClassIds: string[];
  startTime: string;
  endTime: string;
}

export interface RankInput {
  dingdingClassIds: string[];
  displayType: 1 | 2 | 11;
}

export class ProfileEvaluateService {
  constructor(private readonly client: EvaluateClient) {}

  async listBehaviour(input: StudentIdsRangeInput): Promise<BehaviourRecord[]> {
    return this.queryArray<BehaviourRecord>(API_PATHS.listBehaviour, {
      dingdingStudentIds: validateStudentIds(input.dingdingStudentIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listHonor(input: StudentIdsRangeInput): Promise<HonorRecord[]> {
    return this.queryArray<HonorRecord>(API_PATHS.listHonor, {
      dingdingStudentIds: validateStudentIds(input.dingdingStudentIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listRank(input: RankInput): Promise<RankItem[]> {
    return this.queryArray<RankItem>(API_PATHS.listRank, {
      dingdingClassIds: validateClassIds(input.dingdingClassIds),
      displayType: input.displayType,
    });
  }

  async listTeacherEvaluateStatistics(input: ClassIdsRangeInput): Promise<TeacherEvaluateStatisticsItem[]> {
    return this.queryArray<TeacherEvaluateStatisticsItem>(API_PATHS.listTeacherEvaluateStatistics, {
      dingdingClassIds: validateClassIds(input.dingdingClassIds),
      ...normalizeDateRange(input.startTime, input.endTime),
    });
  }

  async listStudentEvaluateStatistics(input: ClassIdsRangeInput): Promise<StudentEvaluateStatisticsItem[]> {
    return this.queryArray<StudentEvaluateStatisticsItem>(API_PATHS.listStudentEvaluateStatistics, {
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
