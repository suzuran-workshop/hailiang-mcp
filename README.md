# 海亮教育综合素质评价 MCP 网关

把海亮教育开放平台的综合素质评价查询接口，封装为 **MCP 只读工具** 供本地 Agent 调用。网关统一处理网关鉴权、时间/ID 约束校验、半年跨度自动拆分、班级数自动分批和明细分页聚合。

## 快速开始

```bash
pnpm install
cp .env.yml.example .env.yml   # 填入开放平台分配的 appKey / appSecret 与网关地址
pnpm build
node dist/index.js             # HTTP 模式，监听 11410，端点 POST /mcp
```

健康检查：`GET http://localhost:11410/health`

## 配置 `.env.yml`

```yaml
GatewayBaseURL: "https://openapi.hailiangedu.com"
AppKey: "your-app-key"
AppSecret: "your-app-secret"
LogLevel: "info"
```

也可通过环境变量覆盖：`HAILIANG_GATEWAY_BASE_URL`、`HAILIANG_APP_KEY`、`HAILIANG_APP_SECRET`、`HAILIANG_LOG_LEVEL`、`HAILIANG_CONFIG_PATH`。

> 鉴权方式以开放平台实际分配为准：默认按 `appKey` / `appSecret` 换取令牌并以 `Authorization: Bearer <token>` 请求网关；若网关使用 `X-App-Key` / `X-App-Secret` 直传，可在配置中设置 `AuthMode: "header"`。业务请求体中无需传 `schoolId`、`campusId`、`staffId` 等鉴权字段。

## 接入 MCP 客户端

`.mcp.json`（Claude Code / Claude Desktop）：

```json
{
  "mcpServers": {
    "hailiang-evaluate": {
      "type": "http",
      "url": "http://localhost:11410/mcp"
    }
  }
}
```

## 工具清单（7 个只读工具）

| 工具 | 对应接口 | 说明 |
| --- | --- | --- |
| `hailiang_class_compare` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listClassCompare` | 班级排行榜：按班级返回总分、维度分、初始分、流动红旗数 |
| `hailiang_class_score_detail` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/pageClassScoreDetail` | 班级加减分明细：多班级全局分页，自动翻页取全 |
| `hailiang_list_behaviour` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listBehaviour` | 学生画像行为表现：总分/加减分/金币/点评记录 |
| `hailiang_list_honor` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listHonor` | 学生画像荣誉奖章：已获得 / 未获得奖章 |
| `hailiang_list_rank` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listRank` | 优秀学生排行榜（本月 / 上月 / 本学期） |
| `hailiang_list_teacher_evaluate_statistics` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listTeacherEvaluateStatistics` | 点评看板：点评总次数、老师参与率、五育分布 |
| `hailiang_list_student_evaluate_statistics` | `/evaluate-gateway/evaluate-core/hailiangOpen/cqjy/listStudentEvaluateStatistics` | 点评看板：学生点评覆盖率 |

另有 Resource `hailiang://guide` 提供接口速查与约束说明。

## 关键约定

- 所有业务接口为 `POST application/json`，HTTP 200 不代表成功，以 `success` / `code`（`"0"` 为成功）为准。
- 班级排行榜与加减分明细：`tenantId` 必传；`dingdingClassIds` 去重后最多 10 个；时间跨度不超过半年；单次查询须在同一学年；所选班级须属于同一学校。网关会自动按半年/学年和 10 个班级拆分请求并合并结果。
- 学生画像与点评看板接口：时间格式 `YYYY-MM-DD`，`dingdingStudentIds` 最多 50 个，`dingdingClassIds` 最多 10 个，时区东八区。
- 所有 ID（含雪花 ID）均以字符串传递，不做数值转换以避免精度丢失。

## 开发

```bash
pnpm typecheck
pnpm test
pnpm build
```

## 参考文档

`docs/` 下保存了对接文档的整理版：
- `docs/class-evaluate.md` — 优秀班级评比开放接口（班级排行榜、班级加减分明细）
- `docs/comprehensive-evaluate.md` — 海亮教育综合素质评价开放接口 API（5 个学生画像/点评看板接口）
- `docs/api-inventory.md` — 生产环境 Evaluate 域开放 API 清单
