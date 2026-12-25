export const SERVER_INSTRUCTIONS = `海亮教育综合素质评价只读 MCP 网关，提供 7 个查询工具。

## 推荐链路
- 优秀班级评比：先 hailiang_class_compare（总分/流动红旗/初始分），再 hailiang_class_score_detail（加减分明细，已自动翻页）。
  两者需 dingdingClassIds、startTime、endTime（tenantId 可选，缺省用服务器配置的 DefaultTenantId）；班级需同一学校、同一学年。
- 学生画像：hailiang_list_behaviour（行为表现/点评记录）、hailiang_list_honor（荣誉奖章），按 dingdingStudentIds（≤50）与 YYYY-MM-DD 日期查询。
- 点评看板：hailiang_list_rank（优秀学生排行，displayType 1本月/2上月/11本学期）、
  hailiang_list_teacher_evaluate_statistics（点评总次数/老师参与率/五育分布）、
  hailiang_list_student_evaluate_statistics（学生点评覆盖率）。

## 关键约定
- 全部工具只读，返回 { success, data, error? }；HTTP 200 不代表业务成功，以 success 为准。
- 所有 ID 用字符串传递，禁止转成数字，避免雪花 ID 精度丢失。
- tenantId 与 DefaultTenantId：省略 tenantId 时自动使用服务器配置的默认租户，Agent 无需知道租户号。
- 班级排行/明细单次限制：班级去重后 ≤10、时间跨度 ≤半年、同一学年；网关已自动拆分并合并。
- 明细分页为多班级全局分页，网关自动翻页取全，无需手动翻页。
- 业务校验错误（如时间超范围、班级不存在）不可重试；"远程调用失败，请稍后重试" 可有限次重试。
- 更多细节可读取 Resource hailiang://guide。`;

export const GUIDE_MARKDOWN = `# 海亮教育综合素质评价接口速查

- 网关：\`/evaluate-gateway/evaluate-core\`（由开放平台统一鉴权，业务请求体不传 schoolId/campusId/staffId）
- 全部 POST / application/json，响应 \`{ success, code, message, data }\`，成功 code 为 "0"

## 工具与接口路径
| 工具 | 路径 |
| --- | --- |
| hailiang_class_compare | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listClassCompare |
| hailiang_class_score_detail | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail |
| hailiang_list_behaviour | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listBehaviour |
| hailiang_list_honor | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listHonor |
| hailiang_list_rank | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listRank |
| hailiang_list_teacher_evaluate_statistics | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listTeacherEvaluateStatistics |
| hailiang_list_student_evaluate_statistics | /evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listStudentEvaluateStatistics |

## 约束
- 班级排行/明细：tenantId 服务端必传（可省略，缺省用 DefaultTenantId）；班级去重后 ≤10；跨度 ≤半年；同学校、同学年；时间支持 yyyy-MM-dd HH:mm:ss 或 yyyy-MM-dd。
  计算规则：dimScore = 时间段内默认检查维度分数合计（已撤回不计），initScore = 校区初始分，totalScore = initScore + dimScore，
  redFlagCount = 流动红旗次数。明细按 checkDate 倒序 + 记录 ID 倒序，scoreType 1 加分 / 2 减分。
- 学生画像/点评看板：时间 YYYY-MM-DD（东八区）；学生 ID ≤50、班级 ID ≤10。

## 常见错误码
- 00500017：租户id/班级id集合/开始时间/结束时间不能为空
- 00500900：业务校验错误（时间格式、跨度超半年、班级超 10 个、跨学校/跨学年、未查询到租户或班级、远程调用失败等）
`;
