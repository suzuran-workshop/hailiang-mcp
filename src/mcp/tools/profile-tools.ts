import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { READ_ONLY } from "./annotations.js";
import { gateway } from "../../gateway/gateway.js";

const tenantId = z.union([z.string().min(1), z.number().int()])
  .describe("租户 ID（必传，须与班级/学生所属租户一致；字符串或整数均可）");
const startDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("开始日期 YYYY-MM-DD（东八区）");
const endDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("结束日期 YYYY-MM-DD（东八区）");
const dingdingStudentIds = z.array(z.string().min(1)).min(1).max(50)
  .describe("钉钉学生 ID 列表（1-50 个，字符串形式）");
const dingdingClassIds = z.array(z.string().min(1)).min(1).max(10)
  .describe("钉钉班级 ID 列表（1-10 个，字符串形式）");

const textResult = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

/** 学生画像与点评看板（5 个工具）。 */
export function registerProfileTools(server: McpServer): void {
  server.tool(
    "hailiang_list_behaviour",
    "获取学生画像行为表现：指定学生在时间范围内的总分、加分、减分、金币及逐条点评记录（含选项、指标、五育类型）",
    { tenantId, dingdingStudentIds, startTime: startDate, endTime: endDate },
    READ_ONLY,
    async (args) => textResult(await gateway.listBehaviour(args)),
  );

  server.tool(
    "hailiang_list_honor",
    "获取学生画像荣誉奖章：已获得奖章与未获得奖章列表（名称、大类、等级、颁发时间、logo）",
    { tenantId, dingdingStudentIds, startTime: startDate, endTime: endDate },
    READ_ONLY,
    async (args) => textResult(await gateway.listHonor(args)),
  );

  server.tool(
    "hailiang_list_rank",
    "获取优秀学生排行榜：按班级返回学生被表扬次数与排名",
    {
      tenantId,
      dingdingClassIds,
      displayType: z.union([z.literal(1), z.literal(2), z.literal(11)])
        .describe("数据展示类型：1 本月、2 上月、11 本学期"),
    },
    READ_ONLY,
    async (args) => textResult(await gateway.listRank(args)),
  );

  server.tool(
    "hailiang_list_teacher_evaluate_statistics",
    "点评看板：获取班级点评总次数、老师参与率与五育分布（德育/智育/体育/美育/劳动教育）",
    { tenantId, dingdingClassIds, startTime: startDate, endTime: endDate },
    READ_ONLY,
    async (args) => textResult(await gateway.listTeacherEvaluateStatistics(args)),
  );

  server.tool(
    "hailiang_list_student_evaluate_statistics",
    "点评看板：获取班级学生点评覆盖率（总覆盖率、未点评学生数、人均被点评次数及各老师覆盖率）",
    { tenantId, dingdingClassIds, startTime: startDate, endTime: endDate },
    READ_ONLY,
    async (args) => textResult(await gateway.listStudentEvaluateStatistics(args)),
  );
}
