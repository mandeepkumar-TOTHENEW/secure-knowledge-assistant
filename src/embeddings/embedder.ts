import crypto from "node:crypto";
import { appConfig } from "../config/index.js";

const HASH_DIM = 64;

let localPipeline: ((text: string) => Promise<number[]>) | null = null;

async function getLocalPipeline(): Promise<
  (text: string) => Promise<number[]>
> {
  if (localPipeline) {
    return localPipeline;
  }
  const { pipeline } = await import("@xenova/transformers");
  const extractor = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2",
    {
      quantized: true,
    },
  );
  localPipeline = async (text: string) => {
    const output = await extractor(text, { pooling: "mean", normalize: true });
    return Array.from(output.data as Float32Array);
  };
  return localPipeline;
}

function hashEmbed(text: string): number[] {
  const vec = new Array<number>(HASH_DIM).fill(0);
  const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const digest = crypto.createHash("sha256").update(token).digest();
    const bucket = digest.readUInt32BE(0) % HASH_DIM;
    vec[bucket] += 1;
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export async function embedText(text: string): Promise<number[]> {
  if (appConfig.embeddingProvider === "hash") {
    return hashEmbed(text);
  }
  const pipeline = await getLocalPipeline();
  return pipeline(text);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) {
    return 0;
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
