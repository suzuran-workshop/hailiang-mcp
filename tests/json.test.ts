import { describe, it, expect } from "vitest";
import { parseJsonPreservingBigInt } from "../src/lib/json.js";

describe("parseJsonPreservingBigInt", () => {
  it("keeps 19-digit snowflake ids as strings", () => {
    const raw = '{"classId":7350109014820732928,"dingdingClassId":1013172292,"score":-5.5,"ok":true}';
    const parsed = parseJsonPreservingBigInt(raw) as Record<string, unknown>;
    expect(parsed["classId"]).toBe("7350109014820732928");
    expect(parsed["dingdingClassId"]).toBe(1013172292);
    expect(parsed["score"]).toBe(-5.5);
    expect(parsed["ok"]).toBe(true);
  });

  it("does not touch digits inside strings or normal numbers", () => {
    const raw = '{"name":"编号7350109014820732928","n":42,"arr":[1,2,3]}';
    const parsed = parseJsonPreservingBigInt(raw) as Record<string, unknown>;
    expect(parsed["name"]).toBe("编号7350109014820732928");
    expect(parsed["n"]).toBe(42);
    expect(parsed["arr"]).toEqual([1, 2, 3]);
  });
});
