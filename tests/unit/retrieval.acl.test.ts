import path from "node:path";
import fs from "node:fs/promises";
import { appConfig } from "../../src/config/index.js";
import { chunkMarkdownFile } from "../../src/ingest/chunker.js";
import { embedText } from "../../src/embeddings/embedder.js";
import {
  saveIndex,
  clearIndexCache,
  loadIndex,
  listSourcesForTeam,
  findChunkBySectionId,
} from "../../src/retrieval/store.js";
import type {
  IndexedChunk,
  KnowledgeIndex,
} from "../../src/retrieval/types.js";

async function buildFixtureIndex(): Promise<void> {
  const samples = [
    {
      file: "all_policy.md",
      raw: `---
title: Code of Conduct
doc_id: all-code-of-conduct
team: all
date: 2026-01-01
version: 1.0
status: current
---
## Gifts
Gifts over 50 USD must be declared.
`,
    },
    {
      file: "hr_secret.md",
      raw: `---
title: Salary Bands
doc_id: hr-salary-bands
team: hr
date: 2026-01-01
version: 1.0
status: current
---
## Bands
Engineer L3 base 120000 USD.
`,
    },
  ];

  const indexed: IndexedChunk[] = [];
  for (const s of samples) {
    for (const c of chunkMarkdownFile(s.file, s.raw)) {
      indexed.push({
        id: c.id,
        text: c.text,
        embedding: await embedText(c.text),
        metadata: c.metadata,
      });
    }
  }

  const index: KnowledgeIndex = {
    version: 1,
    created_at: new Date().toISOString(),
    chunks: indexed,
  };

  await fs.mkdir(appConfig.dataDir, { recursive: true });
  clearIndexCache();
  await saveIndex(index);
}

beforeAll(async () => {
  await buildFixtureIndex();
});

describe("retrieval ACL", () => {
  it("engineering list_sources omits hr documents", async () => {
    const index = await loadIndex();
    const sources = listSourcesForTeam(index, "engineering");
    expect(sources.some((s) => s.doc_id === "hr-salary-bands")).toBe(false);
    expect(sources.some((s) => s.doc_id === "all-code-of-conduct")).toBe(true);
  });

  it("get_document_section returns null for forbidden doc (same as missing)", async () => {
    const index = await loadIndex();
    const hrChunk = index.chunks.find(
      (c) => c.metadata.doc_id === "hr-salary-bands",
    )!;
    const forbidden = findChunkBySectionId(
      index,
      hrChunk.metadata.section_id,
      "engineering",
    );
    expect(forbidden).toBeNull();
    const allowed = findChunkBySectionId(
      index,
      hrChunk.metadata.section_id,
      "hr",
    );
    expect(allowed).not.toBeNull();
  });
});
