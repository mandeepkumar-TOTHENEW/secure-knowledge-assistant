import type { IndexedChunk, SearchHit } from "./types.js";

/** FAQ, glossary, appendix tables — same facts as numbered policy sections. */
export function isSummarySection(chunk: IndexedChunk): boolean {
  const section = chunk.metadata.section.toLowerCase();
  return (
    section.includes("frequently asked") ||
    section.includes("glossary") ||
    section.includes("appendix") ||
    section.includes("quick reference") ||
    section.includes("common terms")
  );
}

/** Numbered handbook-style policy (e.g. "3. Employment Basics > 3.5 Probation"). */
export function isPolicySection(chunk: IndexedChunk): boolean {
  if (isSummarySection(chunk)) {
    return false;
  }
  return /\d+\.\d+/.test(chunk.metadata.section);
}

export function sectionAuthorityRerankAdjust(chunk: IndexedChunk): number {
  if (isPolicySection(chunk)) {
    return 0.05;
  }
  if (isSummarySection(chunk)) {
    return -0.05;
  }
  return 0;
}

/**
 * When the same document has both a policy section and a summary chunk in the
 * candidate list, drop summary chunks so the model is not tempted to cite FAQ.
 */
export function filterSummaryWhenPolicyPresent(hits: SearchHit[]): SearchHit[] {
  const docHasPolicy = new Set<string>();
  for (const h of hits) {
    if (isPolicySection(h.chunk)) {
      docHasPolicy.add(h.chunk.metadata.doc_id);
    }
  }
  if (docHasPolicy.size === 0) {
    return hits;
  }
  return hits.filter(
    (h) =>
      !docHasPolicy.has(h.chunk.metadata.doc_id) || !isSummarySection(h.chunk),
  );
}

export function sectionContextLabel(chunk: IndexedChunk): string {
  if (isPolicySection(chunk)) {
    return "policy";
  }
  if (isSummarySection(chunk)) {
    return "reference-summary";
  }
  return "section";
}
