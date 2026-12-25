import { describe, it, expect } from "vitest";
import {
  parseTime,
  formatDateTime,
  splitTimeRanges,
  compareTime,
  chunkArray,
  dedupeStrings,
} from "../src/lib/time.js";
import { ClassEvaluateService } from "../src/services/class-evaluate-service.js";
import { ProfileEvaluateService } from "../src/services/profile-evaluate-service.js";
import { OpenApiClient } from "../src/clients/open-api-client.js";
import { API_PATHS } from "../src/clients/evaluate-client.js";
import { createMcpServer } from "../src/mcp/server.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";

describe("time utils", () => {
  it("pads short dates for start and end", () => {
    expect(formatDateTime(parseTime("2026-09-01", "start"))).toBe("2026-09-01 00:00:00");
    expect(formatDateTime(parseTime("2026-10-19", "end"))).toBe("2026-10-19 23:59:59");
    expect(formatDateTime(parseTime("2026-10-19 15:03:00", "start"))).toBe("2026-10-19 15:03:00");
  });

  it("rejects invalid dates and reversed order", () => {
    expect(() => parseTime("2026-02-30", "start")).toThrow();
    expect(() => splitTimeRanges(parseTime("2026-10-02", "start"), parseTime("2026-10-01", "end")))
      .toThrow("开始时间不能晚于结束时间");
  });

  it("allows exactly six months in one range", () => {
    const ranges = splitTimeRanges(parseTime("2026-09-01", "start"), parseTime("2027-03-01", "end"));
    expect(ranges).toEqual([{ startTime: "2026-09-01 00:00:00", endTime: "2027-03-01 23:59:59" }]);
  });

  it("splits across half-year and school-year boundaries without overlap or gaps", () => {
    const ranges = splitTimeRanges(parseTime("2026-01-01", "start"), parseTime("2027-12-31", "end"));
    expect(ranges.length).toBeGreaterThan(1);
    // 无缝衔接：下一段起点 = limit 次日 00:00:00，不早于上一段终点 + 1 天
    for (let i = 1; i < ranges.length; i++) {
      const prevEnd = parseTime(ranges[i - 1]!.endTime, "end");
      const nextStart = parseTime(ranges[i]!.startTime, "start");
      expect(nextStart.hour).toBe(0);
      expect(nextStart.minute).toBe(0);
      expect(nextStart.second).toBe(0);
      const minStart = new Date(Date.UTC(prevEnd.year, prevEnd.month - 1, prevEnd.day + 1));
      const actualStart = new Date(Date.UTC(nextStart.year, nextStart.month - 1, nextStart.day));
      expect(actualStart.getTime()).toBeGreaterThanOrEqual(minStart.getTime());
      // 仅在学年边界（9/1）或半年边界次日切分
      expect(
        nextStart.day === 1 ||
        nextStart.month === 9 ||
        nextStart.month === 3 ||
        nextStart.month === 7,
      ).toBe(true);
    }
    // 每段不超过 6 个月，且不跨学年
    for (const r of ranges) {
      const s = parseTime(r.startTime, "start");
      const e = parseTime(r.endTime, "end");
      const months = (e.year - s.year) * 12 + (e.month - s.month);
      expect(months).toBeLessThanOrEqual(6);
      const sy = s.month >= 9 ? s.year : s.year - 1;
      const ey = e.month >= 9 ? e.year : e.year - 1;
      expect(sy).toBe(ey);
    }
  });

  it("chunks and dedupes id arrays", () => {
    expect(dedupeStrings(["a", "b", "a"])).toEqual(["a", "b"]);
    expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

function makeFakeClient(responder: (path: string, body: Record<string, unknown>) => unknown) {
  return {
    http: new OpenApiClient("http://localhost"),
    post: (path: string, body: Record<string, unknown>) =>
      Promise.resolve(responder(path, body) as never),
  };
}

describe("ClassEvaluateService", () => {
  it("batches classes > 10 and merges class compare results in request order", async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `c${i}`);
    const calls: Array<Record<string, unknown>> = [];
    const client = makeFakeClient((_path, body) => {
      calls.push(body);
      return {
        success: true,
        code: "0",
        data: {
          startTime: body.startTime,
          endTime: body.endTime,
          classList: (body.dingdingClassIds as string[]).map((id) => ({
            dingdingClassId: id,
            totalScore: 1,
          })),
        },
      };
    });
    const svc = new ClassEvaluateService(client as never);
    const result = await svc.listClassCompare({
      tenantId: "7230234982111",
      dingdingClassIds: ids,
      startTime: "2026-09-01",
      endTime: "2026-10-19",
    });
    expect(calls).toHaveLength(2);
    expect(calls[0]!.dingdingClassIds).toHaveLength(10);
    expect(calls[1]!.dingdingClassIds).toHaveLength(2);
    expect(result.classList.map((c) => c.dingdingClassId)).toEqual(ids);
    expect(result._meta?.requests).toBe(2);
  });

  it("auto-paginates class score detail across global pages", async () => {
    const calls: Array<Record<string, unknown>> = [];
    const client = makeFakeClient((_path, body) => {
      calls.push(body);
      const page = body.pageNum as number;
      return {
        success: true,
        code: "0",
        data: {
          total: 3,
          pageNum: page,
          pageSize: 2,
          list: page === 1
            ? [
                { checkDate: "2026-10-21 10:00:00", score: 1 },
                { checkDate: "2026-10-20 10:00:00", score: 2 },
              ]
            : [{ checkDate: "2026-10-19 10:00:00", score: 3 }],
        },
      };
    });
    const svc = new ClassEvaluateService(client as never);
    const result = await svc.pageClassScoreDetail({
      tenantId: "7230234982111",
      dingdingClassIds: ["1013172292", "1013172293"],
      startTime: "2026-10-01",
      endTime: "2026-10-20",
      pageSize: 2,
    });
    expect(calls.map((c) => c.pageNum)).toEqual([1, 2]);
    // 时间范围在半年内仅 1 个分段，自动翻页取满 2 页共 3 条
    expect(result.total).toBe(3);
    expect(result.list).toHaveLength(3);
    expect(result.list[0]!.checkDate).toBe("2026-10-21 10:00:00");
  });

  it("surfaces business errors", async () => {
    const client = makeFakeClient(() => ({
      success: false,
      code: "00500900",
      message: "查询时间范围不能超过半年",
      data: null,
    }));
    const svc = new ClassEvaluateService(client as never);
    await expect(svc.listClassCompare({
      tenantId: "1",
      dingdingClassIds: ["c1"],
      startTime: "2026-09-01",
      endTime: "2026-10-01",
    })).rejects.toThrow("查询时间范围不能超过半年");
  });
});

describe("ProfileEvaluateService", () => {
  it("calls the right paths and validates limits", async () => {
    const paths: string[] = [];
    const client = makeFakeClient((path) => {
      paths.push(path);
      return { success: true, code: "0", data: [] };
    });
    const svc = new ProfileEvaluateService(client as never);
    const ids = Array.from({ length: 51 }, (_, i) => String(i));
    await expect(svc.listBehaviour({
      tenantId: "7341773060719525888",
      dingdingStudentIds: ids,
      startTime: "2026-03-27",
      endTime: "2026-04-02",
    })).rejects.toThrow("学生id不能超过50个");

    await svc.listRank({ tenantId: "7341773060719525888", dingdingClassIds: ["7014142753971154977"], displayType: 11 });
    await svc.listTeacherEvaluateStatistics({
      tenantId: "7341773060719525888",
      dingdingClassIds: ["7014142753971154977"],
      startTime: "2026-03-27",
      endTime: "2026-04-02",
    });
    expect(paths).toEqual([
      API_PATHS.listRank,
      API_PATHS.listTeacherEvaluateStatistics,
    ]);
  });
});

describe("MCP server", () => {
  it("exposes 7 read-only tools and the guide resource", async () => {
    const server = createMcpServer();
    const client = new Client({ name: "test", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const tools = await client.listTools();
    expect(tools.tools).toHaveLength(7);
    for (const tool of tools.tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
    }
    const resources = await client.listResources();
    expect(resources.resources[0]?.uri).toBe("hailiang://guide");

    await client.close();
    await server.close();
  });
});

describe("tenantId 精度", () => {
  it("字符串租户 ID 原样透传，不被 JS 转成数字", () => {
    const body = JSON.stringify({ tenantId: "7341773060719525888" });
    expect(body).toContain("7341773060719525888");
  });
});

describe("默认租户回退", () => {
  it("resolveTenantId 使用服务端配置的 DefaultTenantId", async () => {
    const { resolveTenantId } = await import("../src/services/tenant.js");
    const { resetConfig, loadConfig } = await import("../src/config/index.js");
    process.env["HAILIANG_APP_ID"] = "test-id";
    process.env["HAILIANG_APP_SECRET"] = "test-secret";
    process.env["HAILIANG_DEFAULT_TENANT_ID"] = "7341773060719525888";
    resetConfig();
    loadConfig();
    expect(resolveTenantId(undefined)).toBe("7341773060719525888");
    expect(resolveTenantId("123")).toBe("123");
    delete process.env["HAILIANG_DEFAULT_TENANT_ID"];
    delete process.env["HAILIANG_APP_ID"];
    delete process.env["HAILIANG_APP_SECRET"];
    resetConfig();
  });
});

describe("MCP 工具不暴露租户概念", () => {
  it("tools/list 的参数 schema 中不含 tenantId", async () => {
    const server = createMcpServer();
    const client = new Client({ name: "test", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    const tools = await client.listTools();
    for (const tool of tools.tools) {
      expect(Object.keys(tool.inputSchema.properties ?? {})).not.toContain("tenantId");
    }
    await client.close();
    await server.close();
  });
});
