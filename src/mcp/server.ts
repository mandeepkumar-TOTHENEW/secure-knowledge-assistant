import { McpServer } from "@modelcontextprotocol/server";
import type { Team } from "../config/index.js";
import { registerKnowledgeTools } from "./tools.js";

export function createMcpServer(team: Team): McpServer {
  const server = new McpServer({
    name: "secure-knowledge-assistant",
    version: "1.0.0",
  });
  registerKnowledgeTools(server, team);
  return server;
}
