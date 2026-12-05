import matter from "gray-matter";
import path from "node:path";

export type ChunkMetadata = {
  doc_id: string;
  title: string;
  team: string;
  date: string;
  version: string;
  status: string;
  section: string;
  section_id: string;
  source_file: string;
};

export type DocumentChunk = {
  id: string;
  text: string;
  metadata: ChunkMetadata;
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Split markdown body into ## (and ###) sections; each chunk carries YAML metadata.
 */
export function chunkMarkdownFile(
  filePath: string,
  raw: string,
): DocumentChunk[] {
  const parsed = matter(raw);
  const fm = parsed.data as Record<string, unknown>;
  const doc_id = String(fm.doc_id ?? path.basename(filePath, ".md"));
  const title = String(fm.title ?? doc_id);
  const team = String(fm.team ?? "all");
  const date =
    fm.date instanceof Date
      ? fm.date.toISOString().slice(0, 10)
      : String(fm.date ?? "");
  const version = String(fm.version ?? "");
  const status = String(fm.status ?? "current");
  const source_file = path.basename(filePath);

  if (status.toLowerCase().includes("superseded")) {
    return [];
  }

  const body = parsed.content.trim();
  const lines = body.split("\n");
  const chunks: DocumentChunk[] = [];

  let currentH2 = "";
  let currentH3 = "";
  let buffer: string[] = [];

  const flush = () => {
    const sectionParts = [currentH2, currentH3].filter(Boolean);
    const section = sectionParts.join(" > ") || title;
    const sectionSlug = slugify(sectionParts.join("-") || title);
    const section_id = `${doc_id}#${sectionSlug}`;
    const textBody = buffer.join("\n").trim();
    if (!textBody) {
      return;
    }
    const embedText = `${title}\n${section}\n${textBody}`.trim();
    chunks.push({
      id: section_id,
      text: embedText,
      metadata: {
        doc_id,
        title,
        team,
        date,
        version,
        status,
        section,
        section_id,
        source_file,
      },
    });
  };

  for (const line of lines) {
    if (/^#\s+/.test(line) && !/^##\s+/.test(line)) {
      continue;
    }
    const h2 = line.match(/^##\s+(.+)/);
    const h3 = line.match(/^###\s+(.+)/);
    if (h2) {
      flush();
      currentH2 = h2[1].trim();
      currentH3 = "";
      buffer = [];
      continue;
    }
    if (h3) {
      flush();
      currentH3 = h3[1].trim();
      buffer = [];
      continue;
    }
    buffer.push(line);
  }
  flush();

  if (chunks.length === 0 && body) {
    chunks.push({
      id: `${doc_id}#body`,
      text: `${title}\n${body}`,
      metadata: {
        doc_id,
        title,
        team,
        date,
        version,
        status,
        section: title,
        section_id: `${doc_id}#body`,
        source_file,
      },
    });
  }

  return chunks;
}
