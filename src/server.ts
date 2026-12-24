import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "./mcp/server.js";
import { getLogger } from "./lib/logger.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export interface SessionPair {
  transport: StreamableHTTPServerTransport;
  server: McpServer;
  createdAt: number;
}

export type SessionStore = Map<string, SessionPair>;

const SESSION_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 60 * 1000;

function getSessionId(req: IncomingMessage): string | undefined {
  const raw = req.headers["mcp-session-id"];
  return Array.isArray(raw) ? raw[0] : raw;
}

function sendJsonError(res: ServerResponse, status: number, message: string): void {
  if (res.headersSent) return;
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: message }));
}

async function createSessionPair(sessions: SessionStore): Promise<SessionPair> {
  const logger = getLogger();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
    onsessioninitialized: (sessionId: string) => {
      sessions.set(sessionId, { transport, server, createdAt: Date.now() });
      logger.info({ sessionId }, "MCP session initialized");
    },
    onsessionclosed: (sessionId: string) => {
      sessions.delete(sessionId);
      logger.info({ sessionId }, "MCP session closed");
    },
  });
  const server = createMcpServer();
  transport.onclose = () => {
    for (const [id, pair] of sessions) {
      if (pair.transport === transport) {
        sessions.delete(id);
        break;
      }
    }
  };
  await server.connect(transport);
  return { transport, server, createdAt: Date.now() };
}

export async function startHttpServer(port: number): Promise<void> {
  const logger = getLogger();
  const sessions: SessionStore = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [id, pair] of sessions) {
      if (now - pair.createdAt > SESSION_TTL_MS) {
        logger.info({ sessionId: id }, "Expiring MCP session");
        pair.transport.close().catch(() => {});
        sessions.delete(id);
      }
    }
  }, SESSION_CLEANUP_INTERVAL_MS);

  const server = createServer(async (req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "hailiang-evaluate" }));
      return;
    }

    const sessionId = getSessionId(req);
    if (sessionId) {
      const pair = sessions.get(sessionId);
      if (!pair) {
        sendJsonError(res, 404, "Session not found");
        return;
      }
      pair.createdAt = Date.now();
      pair.transport.handleRequest(req, res).catch((err) => {
        logger.error({ err, sessionId }, "MCP request handler error");
        sendJsonError(res, 500, "Internal server error");
      });
    } else {
      try {
        const pair = await createSessionPair(sessions);
        pair.transport.handleRequest(req, res).catch((err) => {
          logger.error({ err }, "MCP request handler error (new session)");
          sendJsonError(res, 500, "Internal server error");
        });
      } catch (err) {
        logger.error({ err }, "Failed to create MCP session");
        sendJsonError(res, 500, "Internal server error");
      }
    }
  });

  server.on("close", () => {
    clearInterval(cleanupTimer);
    for (const [, pair] of sessions) pair.transport.close().catch(() => {});
    sessions.clear();
  });

  logger.info({ port, endpoint: `http://localhost:${port}/mcp` }, "Starting MCP HTTP server...");
  server.listen(port, () => logger.info({ port }, "MCP HTTP server is ready"));
}
