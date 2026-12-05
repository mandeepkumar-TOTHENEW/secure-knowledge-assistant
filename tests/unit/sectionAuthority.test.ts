import {
  filterSummaryWhenPolicyPresent,
  isPolicySection,
  isSummarySection,
} from "../../src/retrieval/sectionAuthority.js";
import type { IndexedChunk } from "../../src/retrieval/types.js";

function chunk(
  overrides: Partial<IndexedChunk["metadata"]> & { section: string },
): IndexedChunk {
  return {
    id: "x",
    text: "t",
    embedding: [],
    metadata: {
      doc_id: overrides.doc_id ?? "all-employee-handbook",
      title: "Handbook",
      team: "all",
      date: "2026-01-10",
      version: "4.0",
      status: "current",
      section: overrides.section,
      section_id: "id",
      source_file: "employee_handbook.md",
    },
  };
}

describe("sectionAuthority", () => {
  it("classifies policy vs summary sections", () => {
    const policy = chunk({
      section: "3. Employment Basics > 3.5 Probation",
    });
    const faq = chunk({
      section: "26. Frequently Asked Questions > 26.4 People Processes",
    });
    expect(isPolicySection(policy)).toBe(true);
    expect(isSummarySection(policy)).toBe(false);
    expect(isSummarySection(faq)).toBe(true);
    expect(isPolicySection(faq)).toBe(false);
  });

  it("never re-adds summary hits when too few policy hits remain (no fallback list)", () => {
    const policy = chunk({
      section: "3. Employment Basics > 3.5 Probation",
    });
    const faq = chunk({
      section: "26. Frequently Asked Questions > 26.4 People Processes",
    });
    const appendix = chunk({
      section:
        "27. Appendices > 27.4 Appendix D: Quick Reference of Key Numbers",
    });
    const filtered = filterSummaryWhenPolicyPresent([
      { chunk: faq, score: 0.9 },
      { chunk: appendix, score: 0.85 },
      { chunk: policy, score: 0.8 },
    ]);
    expect(filtered).toHaveLength(1);
    expect(filtered.some((h) => isSummarySection(h.chunk))).toBe(false);
  });

  it("drops FAQ when policy chunk exists for same doc", () => {
    const policy = chunk({
      section: "3. Employment Basics > 3.5 Probation",
    });
    const faq = chunk({
      section: "26. Frequently Asked Questions > 26.4 People Processes",
    });
    const filtered = filterSummaryWhenPolicyPresent([
      { chunk: faq, score: 0.5 },
      { chunk: policy, score: 0.6 },
    ]);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].chunk.metadata.section).toContain("3.5 Probation");
  });
});
