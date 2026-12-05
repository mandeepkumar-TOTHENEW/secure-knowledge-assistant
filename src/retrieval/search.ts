import { embedText, cosineSimilarity } from "../embeddings/embedder.js";
import type { Team } from "../config/index.js";
import { filterChunksForTeam, loadIndex } from "./store.js";
import type { IndexedChunk, SearchHit } from "./types.js";
import {
  filterSummaryWhenPolicyPresent,
  sectionAuthorityRerankAdjust,
} from "./sectionAuthority.js";

function metadataRerankBoost(chunk: IndexedChunk): number {
  let boost = 0;
  if (chunk.metadata.status.toLowerCase() === "current") {
    boost += 0.03;
  }
  const date = chunk.metadata.date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const ts = Date.parse(`${date}T00:00:00Z`);
    if (!Number.isNaN(ts)) {
      boost += Math.min(0.02, ts / 1e15);
    }
  }
  return boost;
}

function rerankByKeywordOverlap(query: string, hits: SearchHit[]): SearchHit[] {
  const qTokens = new Set(
    query
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2),
  );
  return [...hits].sort((a, b) => {
    const boost = (chunk: IndexedChunk) => {
      const words = chunk.text.toLowerCase().split(/\W+/);
      let overlap = 0;
      for (const w of words) {
        if (qTokens.has(w)) {
          overlap += 1;
        }
      }
      return (
        overlap * 0.02 +
        metadataRerankBoost(chunk) +
        sectionAuthorityRerankAdjust(chunk)
      );
    };
    return b.score + boost(b.chunk) - (a.score + boost(a.chunk));
  });
}

export async function searchKnowledge(
  team: Team,
  query: string,
  limit = 6,
): Promise<SearchHit[]> {
  const index = await loadIndex();
  const pool = filterChunksForTeam(index.chunks, team);
  if (pool.length === 0) {
    return [];
  }
  const queryVec = await embedText(query);
  const scored: SearchHit[] = pool.map((chunk) => ({
    chunk,
    score: cosineSimilarity(queryVec, chunk.embedding),
  }));
  scored.sort((a, b) => b.score - a.score);
  const candidateCount = Math.max(limit * 4, 24);
  const top = scored.slice(0, candidateCount);
  const reranked = rerankByKeywordOverlap(query, top);
  const deduped = filterSummaryWhenPolicyPresent(reranked);
  return deduped.slice(0, limit);
}

export const MIN_RELEVANCE_SCORE = 0.38;
