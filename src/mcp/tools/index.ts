import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerClassTools } from "./class-tools.js";
import { registerProfileTools } from "./profile-tools.js";

export function registerAllTools(server: McpServer): void {
  registerClassTools(server);
  registerProfileTools(server);
}
