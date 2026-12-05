import type { Team } from "../config/index.js";
import { appConfig } from "../config/index.js";
import {
  findChunkBySectionId,
  listSourcesForTeam,
  loadIndex,
} from "../retrieval/store.js";
import { MIN_RELEVANCE_SCORE, searchKnowledge } from "../retrieval/search.js";
import {
  filterSummaryWhenPolicyPresent,
  sectionContextLabel,
} from "../retrieval/sectionAuthority.js";
import type { SearchHit } from "../retrieval/types.js";
import { auditLog } from "../logging/audit.js";

export type Citation = {
  doc_id: string;
  title: string;
  section: string;
  version: string;
};

/** Search hits passed to the answer step (drops FAQ/glossary when policy exists). */
export function hitsForAnswer(hits: SearchHit[]): SearchHit[] {
  return filterSummaryWhenPolicyPresent(hits);
}

export function hitsToCitations(hits: SearchHit[]): Citation[] {
  return hits.map((h) => ({
    doc_id: h.chunk.metadata.doc_id,
    title: h.chunk.metadata.title,
    section: h.chunk.metadata.section,
    version: h.chunk.metadata.version,
  }));
}

export function formatContext(hits: SearchHit[]): string {
  return hits
    .map(
      (h, i) =>
        `[${i + 1}] type=${sectionContextLabel(h.chunk)} | ${h.chunk.metadata.title} — ${h.chunk.metadata.section} (doc_id=${h.chunk.metadata.doc_id}, v${h.chunk.metadata.version}, status=${h.chunk.metadata.status}, date=${h.chunk.metadata.date})\n${h.chunk.text}`,
    )
    .join("\n\n---\n\n");
}

export async function searchKnowledgeForTeam(
  team: Team,
  query: string,
  limit = 6,
): Promise<SearchHit[]> {
  const hits = await searchKnowledge(team, query, limit);
  const relevant = hits.filter((h) => h.score >= MIN_RELEVANCE_SCORE);
  auditLog({
    team,
    tool: "search_knowledge",
    query,
    outcome: relevant.length ? "success" : "not_found",
    detail: `hits=${relevant.length}`,
  });
  return relevant;
}

export async function getDocumentSectionForTeam(team: Team, sectionId: string) {
  const index = await loadIndex();
  const chunk = findChunkBySectionId(index, sectionId, team);
  auditLog({
    team,
    tool: "get_document_section",
    query: sectionId,
    outcome: chunk ? "success" : "not_found",
  });
  if (!chunk) {
    return null;
  }
  return {
    section_id: chunk.metadata.section_id,
    doc_id: chunk.metadata.doc_id,
    title: chunk.metadata.title,
    section: chunk.metadata.section,
    version: chunk.metadata.version,
    text: chunk.text,
  };
}

export async function listSourcesForTeamService(team: Team) {
  const index = await loadIndex();
  const sources = listSourcesForTeam(index, team);
  auditLog({
    team,
    tool: "list_sources",
    query: "",
    outcome: "success",
    detail: `count=${sources.length}`,
  });
  return sources;
}

export function buildRefusalResponse() {
  return {
    answer: appConfig.refusalMessage,
    citations: [] as Citation[],
    refused: true,
  };
}
