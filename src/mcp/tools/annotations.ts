import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";

/** 全部工具均为只读查询，不修改任何外部状态。 */
export const READ_ONLY: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};
