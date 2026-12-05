import fs from "node:fs/promises";
import path from "node:path";
import { appConfig } from "../src/config/index.js";
import { chunkMarkdownFile } from "../src/ingest/chunker.js";
import { embedText } from "../src/embeddings/embedder.js";
import { saveIndex } from "../src/retrieval/store.js";
import type { IndexedChunk, KnowledgeIndex } from "../src/retrieval/types.js";

async function main() {
  const entries = await fs.readdir(appConfig.docsDir);
  const mdFiles = entries.filter((f) => f.endsWith(".md")).sort();
  const allChunks = [];

  for (const file of mdFiles) {
    const full = path.join(appConfig.docsDir, file);
    const raw = await fs.readFile(full, "utf8");
    const chunks = chunkMarkdownFile(full, raw);
    allChunks.push(...chunks);
    console.log(`${file}: ${chunks.length} chunk(s)`);
  }

  const indexed: IndexedChunk[] = [];
  for (const chunk of allChunks) {
    const embedding = await embedText(chunk.text);
    indexed.push({
      id: chunk.id,
      text: chunk.text,
      embedding,
      metadata: chunk.metadata,
    });
  }

  const index: KnowledgeIndex = {
    version: 1,
    created_at: new Date().toISOString(),
    chunks: indexed,
  };

  await saveIndex(index);
  console.log(
    `Wrote ${indexed.length} chunks to ${path.join(appConfig.dataDir, appConfig.indexFile)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
