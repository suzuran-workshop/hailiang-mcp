import { EvaluateClient } from "../clients/evaluate-client.js";
import { ClassEvaluateService, type ClassCompareInput, type ClassScoreDetailInput } from "../services/class-evaluate-service.js";
import {
  ProfileEvaluateService,
  type ClassIdsRangeInput,
  type RankInput,
  type StudentIdsRangeInput,
} from "../services/profile-evaluate-service.js";
import { HailiangError } from "../lib/errors.js";
import { getLogger } from "../lib/logger.js";

export interface Envelope<T> {
  success: boolean;
  data: T | null;
  error?: { code?: string; message: string; retryable: boolean };
}

class GatewayFacade {
  readonly classService: ClassEvaluateService;
  readonly profileService: ProfileEvaluateService;

  constructor(client: EvaluateClient = new EvaluateClient()) {
    this.classService = new ClassEvaluateService(client);
    this.profileService = new ProfileEvaluateService(client);
  }

  private async wrap<T>(fn: () => Promise<T>): Promise<Envelope<T>> {
    try {
      return { success: true, data: await fn() };
    } catch (err) {
      const logger = getLogger();
      const hErr = err instanceof HailiangError
        ? err
        : new HailiangError(err instanceof Error ? err.message : String(err), "UNKNOWN_ERROR", false);
      logger.error({ code: hErr.code, message: hErr.message }, "Gateway request failed");
      return {
        success: false,
        data: null,
        error: { code: hErr.code, message: hErr.message, retryable: hErr.retryable },
      };
    }
  }

  listClassCompare(input: ClassCompareInput) {
    return this.wrap(() => this.classService.listClassCompare(input));
  }

  pageClassScoreDetail(input: ClassScoreDetailInput) {
    return this.wrap(() => this.classService.pageClassScoreDetail(input));
  }

  listBehaviour(input: StudentIdsRangeInput) {
    return this.wrap(() => this.profileService.listBehaviour(input));
  }

  listHonor(input: StudentIdsRangeInput) {
    return this.wrap(() => this.profileService.listHonor(input));
  }

  listRank(input: RankInput) {
    return this.wrap(() => this.profileService.listRank(input));
  }

  listTeacherEvaluateStatistics(input: ClassIdsRangeInput) {
    return this.wrap(() => this.profileService.listTeacherEvaluateStatistics(input));
  }

  listStudentEvaluateStatistics(input: ClassIdsRangeInput) {
    return this.wrap(() => this.profileService.listStudentEvaluateStatistics(input));
  }
}

export const gateway = new GatewayFacade();
export { GatewayFacade };
