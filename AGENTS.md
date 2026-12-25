# 海亮教育综合素质评价 MCP 网关

7 个只读 MCP 工具，覆盖生产环境 Evaluate 域全部已上线接口（学生画像/评价 cqjy 7 个）。Agent 通过 HTTP Streamable MCP 调用，网关统一处理开放平台鉴权、参数约束校验、批量拆分与分页聚合。

## 技术栈
- TypeScript（ESM，Node.js ≥20）
- Vite 8（lib mode SSR build）
- pnpm 12
- `@modelcontextprotocol/sdk` + pino + zod

## 边界与范围
- **范围内**：调用海亮开放平台 `evaluate-gateway` 下 7 个只读查询接口，归一化错误与响应后通过 MCP 返回。
- **非目标（明确排除）**：
  - 写操作（全部工具只读）
  - `schoolTranscript` 成绩报告单（文档未提供请求/响应结构）
  - `hbhsys` 通道成绩类接口（非 evaluate 域）
  - Web UI、数据持久化、业务数据缓存（仅缓存访问令牌）

## 入口与架构
- `src/index.ts` → HTTP MCP 服务（默认端口 11410，`POST /mcp`，`GET /health`）
- 层级：`Config → Auth → Client → Service → Gateway → MCP Tools`
- 全部工具带 `ToolAnnotations`（readOnlyHint / idempotentHint / destructiveHint / openWorldHint）
- 统一返回信封 `{ success, data, error?, meta? }`

## 关键约定
- 网关地址：`GatewayBaseURL`，默认 `https://openapi.hailiangedu.com`；接口前缀 `/evaluate-gateway/evaluate-core`。
- 鉴权由开放平台网关统一完成，业务请求体不传 `schoolId` / `campusId` / `staffId`。
- 班级排行榜、明细分页：班级去重后 ≤10、时间跨度 ≤ 半年、同学校、同学年；网关自动拆分并合并。
- 租户 ID 只存在服务端配置（`DefaultTenantId`），工具 schema / guide / 错误信息中一律不出现 tenantId，Agent 不得感知。
- 明细分页为多班级**全局分页**，按 `checkDate` 倒序 + 记录 ID 倒序；网关自动翻页取全。
- 所有 ID 保持字符串，避免雪花 ID 精度丢失。
- HTTP 200 不代表业务成功，以 `success` / `code === "0"` 为准。

## 目录速查
| 路径 | 职责 |
|---|---|
| `src/index.ts` | 启动入口 |
| `src/server.ts` | HTTP 服务 + MCP 会话管理 |
| `src/config/` | `.env.yml` 加载 + Zod 校验 |
| `src/auth/` | 令牌获取与刷新缓存 |
| `src/clients/` | 裸 HTTP 调用开放平台 |
| `src/services/` | 参数约束校验、半年/学年拆分、分批、分页聚合 |
| `src/gateway/` | 统一门面与错误包装 |
| `src/mcp/` | MCP 服务器、工具定义、instructions 与 Resource |
| `src/lib/` | 错误类、日志、重试、时间工具 |
| `docs/` | 原始对接文档整理版 |
| `tests/` | vitest 单元测试 |
| `.env.yml` | 凭证（gitignored） |
| `.env.yml.example` | 配置模板 |
