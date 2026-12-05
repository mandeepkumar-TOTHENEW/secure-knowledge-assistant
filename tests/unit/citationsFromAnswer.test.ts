import {
  citationsUsedInAnswer,
  hitReferencedInAnswer,
} from "../../src/services/citationsFromAnswer.js";
import type { SearchHit } from "../../src/retrieval/types.js";

function hit(section: string, score = 0.5): SearchHit {
  return {
    score,
    chunk: {
      id: `doc#${section}`,
      text: "body",
      embedding: [],
      metadata: {
        doc_id: "all-employee-handbook",
        title: "Employee Handbook 2026",
        team: "all",
        date: "2026-01-10",
        version: "4",
        status: "current",
        section,
        section_id: `all-employee-handbook#${section}`,
        source_file: "employee_handbook.md",
      },
    },
  };
}

describe("citationsUsedInAnswer", () => {
  it("returns only sections named in the answer", () => {
    const probation = hit("3. Employment Basics > 3.5 Probation", 0.9);
    const training = hit(
      "24. A Guide for People Managers > 24.2 Manager Essentials Training",
      0.8,
    );
    const answer =
      "According to the **Employee Handbook 2026 — 3. Employment Basics > 3.5 Probation**, people managers have **6 months** probation.";
    const citations = citationsUsedInAnswer(answer, [probation, training]);
    expect(citations).toHaveLength(1);
    expect(citations[0].section).toContain("3.5 Probation");
  });

  it("falls back to top hit when answer names no section", () => {
    const a = hit("3. Employment Basics > 3.5 Probation", 0.9);
    const b = hit("3. Employment Basics > 3.6 Notice Periods", 0.5);
    const citations = citationsUsedInAnswer("Six months.", [a, b]);
    expect(citations).toHaveLength(1);
    expect(citations[0].section).toContain("3.5");
  });

  it("detects leaf section headings", () => {
    expect(
      hitReferencedInAnswer(
        "See 3.5 Probation for details.",
        hit("3. Employment Basics > 3.5 Probation"),
      ),
    ).toBe(true);
  });
});
