import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { READ_ONLY } from "./annotations.js";
import { gateway } from "../../gateway/gateway.js";

const tenantId = z.string().min(1).optional()
  .describe("租户 ID（字符串，建议省略——省略时使用服务器配置的默认租户 DefaultTenantId）");
const dingdingClassIds = z.array(z.string().min(1)).min(1)
  .describe("钉钉班级 ID 列表（去重后最多 10 个，超过会自动分批请求；同一学校、同一学年）");
const startTime = z.string()
  .describe("开始时间（含），支持 yyyy-MM-dd HH:mm:ss 或 yyyy-MM-dd（自动补 00:00:00）");
const endTime = z.string()
  .describe("结束时间（含），支持 yyyy-MM-dd HH:mm:ss 或 yyyy-MM-dd（自动补 23:59:59）");

const textResult = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

/** 班级排行榜与班级加减分明细（2 个工具）。 */
export function registerClassTools(server: McpServer): void {
  server.tool(
    "hailiang_class_compare",
    "查询优秀班级评比排行榜：按班级返回时间段内的校区初始分、维度分、总分与流动红旗数量。返回顺序与请求的班级一致；支持自动拆分超半年/跨学年与超过 10 个班级的查询",
    { tenantId, dingdingClassIds, startTime, endTime },
    READ_ONLY,
    async (args) => textResult(await gateway.listClassCompare(args)),
  );

  server.tool(
    "hailiang_class_score_detail",
    "查询班级加减分明细：多班级一次全局分页，按发生时间倒序 + ID 倒序返回检查维度、检查项、选项、带符号分值与加减分类型。网关自动翻页取全，无需手动分页",
    {
      tenantId,
      dingdingClassIds,
      startTime,
      endTime,
      pageNum: z.number().int().min(1).default(1).describe("起始页码，默认 1"),
      pageSize: z.number().int().min(1).max(500).default(100).describe("每页条数，1-500，默认 100"),
      maxPages: z.number().int().min(1).max(500).default(100)
        .describe("自动翻页的最大页数上限，防止数据量过大，默认 100"),
    },
    READ_ONLY,
    async (args) => textResult(await gateway.pageClassScoreDetail(args)),
  );
}
