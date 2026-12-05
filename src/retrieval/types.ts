import type { ChunkMetadata } from "../ingest/chunker.js";

export type IndexedChunk = {
  id: string;
  text: string;
  embedding: number[];
  metadata: ChunkMetadata;
};

export type KnowledgeIndex = {
  version: 1;
  created_at: string;
  chunks: IndexedChunk[];
};

export type SearchHit = {
  chunk: IndexedChunk;
  score: number;
};

export type SourceSummary = {
  doc_id: string;
  title: string;
  team: string;
  version: string;
  status: string;
};
