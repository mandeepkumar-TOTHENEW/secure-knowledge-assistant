import { chunkMarkdownFile } from "../../src/ingest/chunker.js";

describe("chunkMarkdownFile", () => {
  it("skips superseded documents", () => {
    const raw = `---
title: Old
doc_id: hr-leave-policy
team: hr
date: 2024-01-01
version: 1.0
status: superseded by version 2.0
---

## Annual Leave
Old text
`;
    const chunks = chunkMarkdownFile("hr_leave_policy_v1.md", raw);
    expect(chunks).toHaveLength(0);
  });

  it("splits sections and attaches metadata", () => {
    const raw = `---
title: Travel Policy
doc_id: finance-expense-policy
team: finance
date: 2026-01-01
version: 1.0
status: current
---

## Meal Allowance
Daily cap is 40 USD.

## Receipts
Receipt required above 25 USD.
`;
    const chunks = chunkMarkdownFile("finance_expense_policy.md", raw);
    expect(chunks).toHaveLength(2);
    expect(chunks[0].metadata.team).toBe("finance");
    expect(chunks[0].metadata.section).toContain("Meal Allowance");
  });
});
