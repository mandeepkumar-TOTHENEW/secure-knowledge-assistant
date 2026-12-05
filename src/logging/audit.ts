import pino from "pino";
import { appConfig } from "../config/index.js";
import type { Team } from "../config/index.js";

export const logger = pino({ level: appConfig.logLevel });

export type AuditOutcome =
  | "success"
  | "refusal"
  | "error"
  | "unauthorized"
  | "not_found";

export function auditLog(event: {
  team?: Team;
  tool: string;
  query: string;
  outcome: AuditOutcome;
  detail?: string;
}): void {
  logger.info({
    type: "audit",
    team: event.team,
    tool: event.tool,
    query: event.query,
    outcome: event.outcome,
    detail: event.detail,
  });
}
