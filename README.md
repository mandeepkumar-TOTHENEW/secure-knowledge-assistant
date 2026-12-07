# Secure Knowledge Assistant

Team-scoped RAG assistant for company policy documents. Answers include citations; HR and finance content is visible only to the matching API key (server-side ACL, not prompts).

## Quick start

```bash
cp .env.example .env
# Set ANTHROPIC_API_KEY and rotate API_KEY_* values

npm install
npm run ingest
npm run dev
```

```bash
curl -s http://localhost:4012/ask \
  -H "Authorization: Bearer $API_KEY_ENGINEERING" \
  -H "Content-Type: application/json" \
  -d '{"question":"What is the gift disclosure threshold?"}' | jq
```

## Environment

| Variable              | Purpose                                |
| --------------------- | -------------------------------------- |
| `ANTHROPIC_API_KEY`   | LLM answers and optional query rewrite |
| `ANTHROPIC_MODEL`     | Claude model id                        |
| `API_KEY_HR`          | Bearer token → `hr` team               |
| `API_KEY_FINANCE`     | Bearer token → `finance` team          |
| `API_KEY_ENGINEERING` | Bearer token → `engineering` team      |
| `EMBEDDING_PROVIDER`  | `local` (default) or `hash` (tests)    |

**Docker Compose (`env_file: .env`):** Compose treats `$` in values as variable substitution. If an API key contains `$`, write `$$` for each literal dollar in `.env`, or use keys without `$`. After changing `.env`, run `docker compose up -d --force-recreate` (rebuild is not required). Host `curl` with `$API_KEY_*` uses your **shell** exports — `set -a && source .env && set +a` or paste the key in single quotes.

## API

- `GET /api-docs` — Swagger UI
- `GET /api-docs.json` — OpenAPI 3 spec
- `GET /health` — liveness
- `POST /ask` — body `{ "question": "..." }`, header `Authorization: Bearer <API_KEY_*>`
- `POST /mcp` — Streamable HTTP MCP (**Authorization header only**; same keys as `/ask`)

In Swagger UI, use **Authorize** and paste the raw API key value (no `Bearer ` prefix); the UI sends it as a Bearer token.

## MCP (HTTP only)

Team scope comes from the client’s Bearer token on each request (never from a separate server MCP env var).

**Tools:** `search_knowledge`, `get_document_section`, `list_sources`

**Example MCP client config** (URL + header):

```json
{
  "mcpServers": {
    "secure-knowledge": {
      "url": "http://localhost:4012/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY_ENGINEERING"
      }
    }
  }
}
```

Use `API_KEY_HR`, `API_KEY_FINANCE`, or `API_KEY_ENGINEERING` depending on which corpus the user should see.

## Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    HTTP["POST /ask"]
    MCP["MCP tools"]
  end
  subgraph auth [Auth]
    Keys["API_KEY_HR / FINANCE / ENGINEERING"]
    Team["caller team"]
  end
  subgraph retrieval [Retrieval]
    Index["JSON index + embeddings"]
    ACL["filter team all or owned"]
    Search["vector search + rerank"]
  end
  subgraph agent [LangGraph]
    R1[retrieve]
    RW[rewrite once]
    R2[retrieve again]
    A[answer with citations]
    X[refuse]
  end
  HTTP --> Keys --> Team
  MCP --> Keys
  Team --> ACL
  ACL --> Search
  Index --> Search
  Search --> R1
  R1 --> RW
  RW --> R2
  R2 --> A
  R1 --> A
  A --> X
```

## Docker

```bash
docker compose up --build
```

Runs ingest on startup, then serves on port `4012`. Environment comes from `.env` at container create time; see the Compose `$` note under [Environment](#environment).

## Tests

```bash
npm test
```

## Ingestion

```bash
npm run ingest
```

Reads `docs/*.md`, skips `status: superseded`, chunks by `##` / `###`, embeds locally (`Xenova/all-MiniLM-L6-v2`), writes `data/index.json`.
