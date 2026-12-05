import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

export type Team = "hr" | "finance" | "engineering";

const API_KEY_ENV_MAP: { env: string; team: Team }[] = [
  { env: "API_KEY_HR", team: "hr" },
  { env: "API_KEY_FINANCE", team: "finance" },
  { env: "API_KEY_ENGINEERING", team: "engineering" },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export const appConfig = {
  port: Number(process.env.PORT ?? 4012),
  docsDir: path.resolve(
    process.env.DOCS_DIR ?? path.join(process.cwd(), "docs"),
  ),
  dataDir: path.resolve(
    process.env.DATA_DIR ?? path.join(process.cwd(), "data"),
  ),
  indexFile: process.env.INDEX_FILE ?? "index.json",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY?.trim() ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5-20251001",
  anthropicMaxTokens: Number(process.env.ANTHROPIC_MAX_TOKENS ?? 1024),
  embeddingProvider: (process.env.EMBEDDING_PROVIDER ?? "local") as
    | "local"
    | "hash",
  logLevel: process.env.LOG_LEVEL ?? "info",
  knowledgeApiKey: process.env.KNOWLEDGE_API_KEY?.trim() ?? "",
  refusalMessage: "I don't know based on the available knowledge base.",
};

export function buildApiKeyRegistry(): Map<string, Team> {
  const map = new Map<string, Team>();
  for (const { env, team } of API_KEY_ENV_MAP) {
    const key = process.env[env]?.trim();
    if (key) {
      map.set(key, team);
    }
  }
  return map;
}

export function getIndexPath(): string {
  return path.join(appConfig.dataDir, appConfig.indexFile);
}

/** Validate startup for API/MCP servers (not required for unit tests with overrides). */
export function assertRuntimeConfig(): void {
  const registry = buildApiKeyRegistry();
  if (registry.size === 0) {
    throw new Error(
      "Configure at least one API_KEY_HR, API_KEY_FINANCE, or API_KEY_ENGINEERING",
    );
  }
}
