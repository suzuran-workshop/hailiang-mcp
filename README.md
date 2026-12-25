# 海亮教育综合素质评价开放接口 MCP 网关

把海亮开放平台「综合素质评价」7 个查询接口封装为 **MCP 只读工具**，供本地 Agent 调用。网关负责 OAuth2 令牌管理、`x-auth-*` 签名、时间/班级拆分和明细分页聚合。

## 快速开始

```bash
pnpm install
cp .env.yml.example .env.yml   # 填入开放平台 AppId / AppSecret
pnpm build
node dist/index.js             # HTTP 模式，监听 11412（可用 HAILIANG_PORT 覆盖）
```

健康检查：`GET http://localhost:11412/health`

## 配置 `.env.yml`

```yaml
GatewayBaseURL: "https://openapi.hailiangedu.com"
ApiPrefix: "/evaluate-gateway/evaluate-core"
AppId: "xxxx"                    # 开放平台门户 → 应用 → AppId
AppSecret: "xxxx"
TokenURL: "https://openapi.hailiangtech.cn/api/oauth2/access_token"
RefreshURL: "https://openapi.hailiangtech.cn/api/oauth2/refresh_token"
SignType: "HLOP-SHA256-Hmac"
LogLevel: "info"
```

也可用环境变量覆盖：`HAILIANG_APP_ID`、`HAILIANG_APP_SECRET`、`HAILIANG_GATEWAY_BASE_URL`、`HAILIANG_API_PREFIX`、`HAILIANG_LOG_LEVEL`、`HAILIANG_CONFIG_PATH`。

**鉴权链路**（见开放平台「获取应用的 Access Token」「通用参数」「签名与验签」文档）：

1. `GET TokenURL?client_id=AppId&client_secret=AppSecret&grant_type=hailiang_client_credentials` 换取 `access_token`（有效期 7200s，提前 300s 刷新，过期前用 `refresh_token` 续期）；
2. 业务请求头携带 `x-auth-token`、`x-auth-appId`、`x-auth-sign-type`、`x-auth-sign-timestamp`（毫秒）、`x-auth-sign-noncestr`（8 位字母数字）、`x-auth-sign-path`、`x-auth-content-md5`（body 的 SHA-256）、`x-auth-sign`；
3. 签名规则：上述参数（除 `x-auth-sign`）按 key 排序后「key+value」拼接，`HLOP-SHA256-Hmac` 用 AppSecret 做 HMAC-SHA256，`HLOP-SHA256` 追加密钥后做 SHA-256，输出小写十六进制。

> 网关返回 `10008 认证失败` 时，客户端会强制刷新令牌并重试一次。

## 接入 MCP 客户端

`.mcp.json`（Claude Code / Claude Desktop）：

```json
{
  "mcpServers": {
    "hailiang-evaluate": {
      "type": "http",
      "url": "http://localhost:11412/mcp"
    }
  }
}
```

## 工具清单（7 个只读工具）

| 工具 | 接口路径 | 说明 |
| --- | --- | --- |
| `hailiang_class_compare` | `/hailiangOpen/cqjy/listClassCompare` | 班级排行榜：总分、维度分、初始分、流动红旗 |
| `hailiang_class_score_detail` | `/hailiangOpen/cqjy/pageClassScoreDetail` | 班级加减分明细：多班级全局分页，自动翻页取全 |
| `hailiang_list_behaviour` | `/hailiangOpen/cqjy/listBehaviour` | 学生画像行为表现：总分/加减分/金币/点评记录 |
| `hailiang_list_honor` | `/hailiangOpen/cqjy/listHonor` | 学生画像荣誉奖章：已获得 / 未获得 |
| `hailiang_list_rank` | `/hailiangOpen/cqjy/listRank` | 优秀学生排行榜（本月 / 上月 / 本学期） |
| `hailiang_list_teacher_evaluate_statistics` | `/hailiangOpen/cqjy/listTeacherEvaluateStatistics` | 点评看板：点评总次数、老师参与率、五育分布 |
| `hailiang_list_student_evaluate_statistics` | `/hailiangOpen/cqjy/listStudentEvaluateStatistics` | 点评看板：学生点评覆盖率 |

另有 Resource `hailiang://guide` 提供接口速查与约束说明。

## 关键约定

- 统一返回 `{ success, data, error? }`；HTTP 200 不代表成功，以 `success` / `code = "0"` 为准。
- 班级排行榜与明细：`dingdingClassIds` 去重后最多 10 个；时间跨度 ≤ 半年；同一学年、同一学校。网关会自动拆分并合并结果。
- 身份/范围字段（如租户）由服务端 `.env.yml` 配置注入，**工具参数中不暴露**；Agent 只需传业务参数。
- 学生画像与点评看板：时间 `YYYY-MM-DD`（东八区），`dingdingStudentIds` 最多 50，`dingdingClassIds` 最多 10。
- 所有 ID 以字符串传递，避免雪花 ID 精度丢失。

## 开发

```bash
pnpm typecheck
pnpm test
pnpm build
```

## 参考文档

- `docs/class-evaluate.md` — 优秀班级评比开放接口（班级排行榜、班级加减分明细）
- `docs/comprehensive-evaluate.md` — 海亮教育综合素质评价开放接口 API（5 个学生画像/点评看板接口）
- `docs/api-inventory.md` — 生产环境 Evaluate 域开放 API 清单
- `docs/integration-guide.html` — 开放平台在线总文档（海亮教育星未来开放接口 v1.1，2026-12-03）
