import type { SearchHit } from "../retrieval/types.js";
import type { Citation } from "./knowledge.js";

function normalizeForMatch(text: string): string {
  return text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function sectionLeaf(section: string): string {
  const parts = section.split(" > ");
  return parts[parts.length - 1]?.trim() ?? section;
}

/** True when the answer text names this chunk's title or section path. */
export function hitReferencedInAnswer(answer: string, hit: SearchHit): boolean {
  const haystack = normalizeForMatch(answer);
  if (!haystack) {
    return false;
  }
  const { section } = hit.chunk.metadata;
  const sectionNorm = normalizeForMatch(section);
  const leafNorm = normalizeForMatch(sectionLeaf(section));

  if (sectionNorm.length >= 8 && haystack.includes(sectionNorm)) {
    return true;
  }
  if (leafNorm.length >= 6 && haystack.includes(leafNorm)) {
    return true;
  }
  const leafNumber = sectionLeaf(section).match(/(\d+\.\d+)/);
  if (leafNumber && haystack.includes(leafNumber[1])) {
    const words = leafNorm.split(" ").filter((w) => w.length > 2);
    const hits = words.filter((w) => haystack.includes(w));
    if (hits.length >= Math.min(2, words.length)) {
      return true;
    }
  }
  return false;
}

export function citationsUsedInAnswer(
  answer: string,
  hits: SearchHit[],
): Citation[] {
  if (hits.length === 0) {
    return [];
  }
  const matched = hits.filter((h) => hitReferencedInAnswer(answer, h));
  const pool =
    matched.length > 0
      ? matched
      : [...hits].sort((a, b) => b.score - a.score).slice(0, 1);
  const seen = new Set<string>();
  const citations: Citation[] = [];
  for (const h of pool) {
    const key = h.chunk.metadata.section_id;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    citations.push({
      doc_id: h.chunk.metadata.doc_id,
      title: h.chunk.metadata.title,
      section: h.chunk.metadata.section,
      version: h.chunk.metadata.version,
    });
  }
  return citations;
}
