import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Team } from "../config/index.js";
import {
  getDocumentSectionForTeam,
  listSourcesForTeamService,
  searchKnowledgeForTeam,
} from "../services/knowledge.js";

export function registerKnowledgeTools(server: McpServer, team: Team): void {
  server.registerTool(
    "search_knowledge",
    {
      title: "Search knowledge",
      description:
        "Semantic search across documents allowed for the authenticated team.",
      inputSchema: {
        query: z.string().min(1).describe("Natural language search query"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Max results (default 6)"),
      },
    },
    async ({ query, limit }) => {
      const hits = await searchKnowledgeForTeam(team, query, limit ?? 6);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              hits.map((h) => ({
                section_id: h.chunk.metadata.section_id,
                doc_id: h.chunk.metadata.doc_id,
                title: h.chunk.metadata.title,
                section: h.chunk.metadata.section,
                score: h.score,
                excerpt: h.chunk.text.slice(0, 400),
              })),
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_document_section",
    {
      title: "Get document section",
      description:
        "Fetch a section by section_id if visible to the authenticated team.",
      inputSchema: {
        section_id: z.string().min(1),
      },
    },
    async ({ section_id }) => {
      const section = await getDocumentSectionForTeam(team, section_id);
      if (!section) {
        return {
          content: [
            { type: "text" as const, text: JSON.stringify({ found: false }) },
          ],
        };
      }
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ found: true, ...section }),
          },
        ],
      };
    },
  );

  server.registerTool(
    "list_sources",
    {
      title: "List sources",
      description: "List document metadata visible to the authenticated team.",
      inputSchema: {},
    },
    async () => {
      const sources = await listSourcesForTeamService(team);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(sources, null, 2) },
        ],
      };
    },
  );
}
