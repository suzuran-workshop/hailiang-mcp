import { OpenApiClient } from "./open-api-client.js";

const PREFIX = "/evaluate-gateway/evaluate-core";

export const API_PATHS = {
  listClassCompare: `${PREFIX}/hailiangOpen/cqjy/listClassCompare`,
  pageClassScoreDetail: `${PREFIX}/hailiangOpen/cqjy/pageClassScoreDetail`,
  listBehaviour: `${PREFIX}/hailiangOpen/cqjy/listBehaviour`,
  listHonor: `${PREFIX}/hailiangOpen/cqjy/listHonor`,
  listRank: `${PREFIX}/hailiangOpen/cqjy/listRank`,
  listTeacherEvaluateStatistics: `${PREFIX}/hailiangOpen/cqjy/listTeacherEvaluateStatistics`,
  listStudentEvaluateStatistics: `${PREFIX}/hailiangOpen/cqjy/listStudentEvaluateStatistics`,
} as const;

export class EvaluateClient {
  constructor(readonly http: OpenApiClient = new OpenApiClient()) {}

  post<T = unknown>(path: string, body: Record<string, unknown>) {
    return this.http.request<T>({ path, body, method: "POST" });
  }
}
