import { OpenApiClient } from "./open-api-client.js";

export const API_PATHS = {
  listClassCompare: "/hailiangOpen/cqjy/listClassCompare",
  pageClassScoreDetail: "/hailiangOpen/cqjy/pageClassScoreDetail",
  listBehaviour: "/hailiangOpen/cqjy/listBehaviour",
  listHonor: "/hailiangOpen/cqjy/listHonor",
  listRank: "/hailiangOpen/cqjy/listRank",
  listTeacherEvaluateStatistics: "/hailiangOpen/cqjy/listTeacherEvaluateStatistics",
  listStudentEvaluateStatistics: "/hailiangOpen/cqjy/listStudentEvaluateStatistics",
} as const;

export class EvaluateClient {
  constructor(readonly http: OpenApiClient = new OpenApiClient()) {}

  post<T = unknown>(path: string, body: Record<string, unknown>) {
    return this.http.request<T>({ path, body, method: "POST" });
  }
}
