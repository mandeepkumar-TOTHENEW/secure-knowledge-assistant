import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { appConfig, assertRuntimeConfig } from "./config/index.js";
import { resolveTeamFromToken } from "./auth/resolveTeam.js";
import { createMcpServer } from "./mcp/server.js";

async function main() {
  assertRuntimeConfig();
  if (!appConfig.knowledgeApiKey) {
    throw new Error(
      "Set KNOWLEDGE_API_KEY to one of API_KEY_HR | API_KEY_FINANCE | API_KEY_ENGINEERING",
    );
  }
  const team = resolveTeamFromToken(appConfig.knowledgeApiKey);
  const server = createMcpServer(team);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
