import { ChatAnthropic } from "@langchain/anthropic";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import type { Team } from "../config/index.js";
import { appConfig } from "../config/index.js";
import {
  buildRefusalResponse,
  formatContext,
  hitsForAnswer,
  searchKnowledgeForTeam,
  type Citation,
} from "../services/knowledge.js";
import type { SearchHit } from "../retrieval/types.js";
import { auditLog } from "../logging/audit.js";
import { citationsUsedInAnswer } from "../services/citationsFromAnswer.js";

export type AskResult = {
  answer: string;
  citations: Citation[];
  refused: boolean;
};

const AgentState = Annotation.Root({
  team: Annotation<Team>,
  question: Annotation<string>,
  rewrittenQuestion: Annotation<string | undefined>,
  rewriteUsed: Annotation<boolean>,
  hits: Annotation<SearchHit[]>,
  answer: Annotation<string | undefined>,
  citations: Annotation<Citation[]>,
  refused: Annotation<boolean>,
});

function model(): ChatAnthropic | null {
  if (!appConfig.anthropicApiKey) {
    return null;
  }
  return new ChatAnthropic({
    apiKey: appConfig.anthropicApiKey,
    model: appConfig.anthropicModel,
    temperature: 0,
    topP: null,
    maxTokens: appConfig.anthropicMaxTokens,
  });
}

function answerSystemPrompt(): string {
  const refusal = appConfig.refusalMessage;
  return [
    "You answer using ONLY the numbered context blocks below.",
    "Rules:",
    `- Cite the document title and full section heading (e.g. "3. Employment Basics > 3.5 Probation") for every source you rely on; omit sources you do not use.`,
    `- Prefer blocks labeled "policy" (numbered policy sections) over "reference-summary" (FAQ, glossary, appendix). Never cite or mention reference-summary sections; use policy sections only.`,
    `- If the question names a specific role, case, or employee type, state only the rule that applies to that case; do not restate the general rule for other employees unless the question asks for a comparison.`,
    `- If blocks disagree (numbers, dates, or policy wording), prefer the block with status "current"; if several are current, prefer the newer date/version and the section that directly answers the question. Do not blend conflicting facts across blocks.`,
    `- Use one primary source when possible; do not invent details.`,
    `- If context is insufficient to answer confidently, reply exactly: ${refusal}`,
  ].join("\n");
}

async function retrieveNode(
  state: typeof AgentState.State,
): Promise<Partial<typeof AgentState.State>> {
  const q = state.rewrittenQuestion ?? state.question;
  const hits = await searchKnowledgeForTeam(state.team, q);
  return { hits };
}

async function maybeRewriteNode(
  state: typeof AgentState.State,
): Promise<Partial<typeof AgentState.State>> {
  if (state.rewriteUsed || state.hits.length > 0) {
    return {};
  }
  const llm = model();
  if (!llm) {
    return { rewriteUsed: true };
  }
  const prompt = `Rewrite this employee policy question into a short search query (one line, no preamble):\n${state.question}`;
  const response = await llm.invoke(prompt);
  const text =
    typeof response.content === "string"
      ? response.content
      : String(response.content);
  return { rewrittenQuestion: text.trim(), rewriteUsed: true };
}

async function answerNode(
  state: typeof AgentState.State,
): Promise<Partial<typeof AgentState.State>> {
  if (state.hits.length === 0) {
    const refused = buildRefusalResponse();
    auditLog({
      team: state.team,
      tool: "ask",
      query: state.question,
      outcome: "refusal",
    });
    return {
      answer: refused.answer,
      citations: refused.citations,
      refused: true,
    };
  }

  const answerHits = hitsForAnswer(state.hits);
  const context = formatContext(answerHits);
  const llm = model();

  if (!llm) {
    const excerpt = state.hits[0].chunk.text.slice(0, 500);
    auditLog({
      team: state.team,
      tool: "ask",
      query: state.question,
      outcome: "success",
      detail: "no-llm",
    });
    return {
      answer: excerpt,
      citations: citationsUsedInAnswer(excerpt, answerHits),
      refused: false,
    };
  }

  const system = answerSystemPrompt();
  const user = `Question: ${state.question}\n\nContext:\n${context}`;
  const response = await llm.invoke([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
  const answer =
    typeof response.content === "string"
      ? response.content
      : String(response.content);

  const refused =
    answer.trim() === appConfig.refusalMessage ||
    answer.toLowerCase().includes("i don't know");

  const citations = refused ? [] : citationsUsedInAnswer(answer, answerHits);

  auditLog({
    team: state.team,
    tool: "ask",
    query: state.question,
    outcome: refused ? "refusal" : "success",
  });

  return { answer, citations, refused };
}

function buildGraph() {
  const graph = new StateGraph(AgentState)
    .addNode("retrieve", retrieveNode)
    .addNode("maybeRewrite", maybeRewriteNode)
    .addNode("retrieveAfterRewrite", retrieveNode)
    .addNode("generateAnswer", answerNode)
    .addEdge(START, "retrieve")
    .addConditionalEdges(
      "retrieve",
      (state) =>
        state.hits.length > 0 || state.rewriteUsed
          ? "generateAnswer"
          : "maybeRewrite",
      {
        generateAnswer: "generateAnswer",
        maybeRewrite: "maybeRewrite",
      },
    )
    .addEdge("maybeRewrite", "retrieveAfterRewrite")
    .addEdge("retrieveAfterRewrite", "generateAnswer")
    .addEdge("generateAnswer", END);

  return graph.compile();
}

const compiledGraph = buildGraph();

export async function askQuestion(
  team: Team,
  question: string,
): Promise<AskResult> {
  const result = await compiledGraph.invoke({
    team,
    question,
    rewriteUsed: false,
    hits: [],
    citations: [],
    refused: false,
  });

  return {
    answer: result.answer ?? appConfig.refusalMessage,
    citations: result.citations ?? [],
    refused: Boolean(result.refused),
  };
}
