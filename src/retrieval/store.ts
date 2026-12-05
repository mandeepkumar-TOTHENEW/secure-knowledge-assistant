import fs from "node:fs/promises";
import path from "node:path";
import { canAccessDoc } from "../access/canAccess.js";
import { getIndexPath } from "../config/index.js";
import type { Team } from "../config/index.js";
import type { IndexedChunk, KnowledgeIndex } from "./types.js";

let cachedIndex: KnowledgeIndex | null = null;

export async function loadIndex(): Promise<KnowledgeIndex> {
  if (cachedIndex) {
    return cachedIndex;
  }
  const filePath = getIndexPath();
  const raw = await fs.readFile(filePath, "utf8");
  cachedIndex = JSON.parse(raw) as KnowledgeIndex;
  return cachedIndex;
}

export function clearIndexCache(): void {
  cachedIndex = null;
}

export async function saveIndex(index: KnowledgeIndex): Promise<void> {
  const filePath = getIndexPath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(index, null, 2), "utf8");
  cachedIndex = index;
}

export function filterChunksForTeam(
  chunks: IndexedChunk[],
  team: Team,
): IndexedChunk[] {
  return chunks.filter((c) =>
    canAccessDoc(team, c.metadata.team as Team | "all"),
  );
}

export function findChunkBySectionId(
  index: KnowledgeIndex,
  sectionId: string,
  team: Team,
): IndexedChunk | null {
  const chunk = index.chunks.find(
    (c) => c.metadata.section_id === sectionId || c.id === sectionId,
  );
  if (!chunk) {
    return null;
  }
  if (!canAccessDoc(team, chunk.metadata.team as Team | "all")) {
    return null;
  }
  return chunk;
}

export function listSourcesForTeam(index: KnowledgeIndex, team: Team) {
  const seen = new Set<string>();
  const sources = [];
  for (const chunk of filterChunksForTeam(index.chunks, team)) {
    const key = chunk.metadata.doc_id;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    sources.push({
      doc_id: chunk.metadata.doc_id,
      title: chunk.metadata.title,
      team: chunk.metadata.team,
      version: chunk.metadata.version,
      status: chunk.metadata.status,
    });
  }
  return sources.sort((a, b) => a.title.localeCompare(b.title));
}
