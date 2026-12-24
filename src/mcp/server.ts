import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAllTools } from "./tools/index.js";
import { SERVER_INSTRUCTIONS, GUIDE_MARKDOWN } from "./guide.js";

export function createMcpServer(): McpServer {
  const server = new McpServer(
    { name: "hailiang-evaluate", version: "1.0.0" },
    { instructions: SERVER_INSTRUCTIONS },
  );

  registerAllTools(server);

  server.registerResource(
    "guide",
    "hailiang://guide",
    {
      title: "海亮教育评价接口速查",
      description: "全部 7 个只读工具的接口路径、约束与错误码说明",
      mimeType: "text/markdown",
    },
    async (uri) => ({ contents: [{ uri: uri.href, text: GUIDE_MARKDOWN }] }),
  );

  return server;
}
